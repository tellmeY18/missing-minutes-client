import { useState, useEffect, useCallback } from '@lynx-js/react';
import './App.css';

interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end?: Date;
  allDay: boolean;
}

interface Calendar {
  username: string;
  name: string;
}

interface AuthState {
  isAuthenticated: boolean;
  username: string;
  password: string;
}

const parseICalDate = (dateStr: string): Date => {
  if (dateStr.includes('T')) {
    // DateTime format: YYYYMMDDTHHMMSS
    const year = parseInt(dateStr.substr(0, 4));
    const month = parseInt(dateStr.substr(4, 2)) - 1;
    const day = parseInt(dateStr.substr(6, 2));
    const hour = parseInt(dateStr.substr(9, 2));
    const minute = parseInt(dateStr.substr(11, 2));
    return new Date(year, month, day, hour, minute);
  } else {
    // Date only format: YYYYMMDD
    const year = parseInt(dateStr.substr(0, 4));
    const month = parseInt(dateStr.substr(4, 2)) - 1;
    const day = parseInt(dateStr.substr(6, 2));
    return new Date(year, month, day);
  }
};

const parseICalData = (icalData: string): CalendarEvent[] => {
  const events: CalendarEvent[] = [];
  const lines = icalData.split('\n').map((line) => line.trim());

  let currentEvent: Partial<CalendarEvent> | null = null;
  let eventId = 0;

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      currentEvent = { id: (++eventId).toString(), allDay: false };
    } else if (line === 'END:VEVENT' && currentEvent) {
      if (currentEvent.title && currentEvent.start) {
        events.push(currentEvent as CalendarEvent);
      }
      currentEvent = null;
    } else if (currentEvent && line.startsWith('SUMMARY:')) {
      currentEvent.title = line.substring(8);
    } else if (currentEvent && line.startsWith('DTSTART')) {
      const dateMatch = line.match(/DTSTART[^:]*:(.+)/);
      if (dateMatch) {
        currentEvent.start = parseICalDate(dateMatch[1]);
        currentEvent.allDay = !dateMatch[1].includes('T');
      }
    } else if (currentEvent && line.startsWith('DTEND')) {
      const dateMatch = line.match(/DTEND[^:]*:(.+)/);
      if (dateMatch) {
        currentEvent.end = parseICalDate(dateMatch[1]);
      }
    } else if (currentEvent && line.startsWith('UID:')) {
      currentEvent.id = line.substring(4);
    }
  }

  return events;
};

export function App(props: { onRender?: () => void }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [availableCalendars] = useState<Calendar[]>([
    { username: 'john', name: 'work' },
    { username: 'jane', name: 'personal' },
    { username: 'team', name: 'meetings' },
  ]);
  const [selectedCalendar, setSelectedCalendar] = useState<Calendar>(
    availableCalendars[0],
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [mode, setMode] = useState<'view' | 'admin'>('view');
  const [auth, setAuth] = useState<AuthState>({
    isAuthenticated: false,
    username: '',
    password: '',
  });
  const [connectionStatus, setConnectionStatus] = useState<
    'unknown' | 'connected' | 'failed'
  >('unknown');
  const [showUsernameInput, setShowUsernameInput] = useState(false);
  const [showPasswordInput, setShowPasswordInput] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  // Server configuration options
  const serverOptions = [
    'http://localhost:8080',
    'http://10.226.214.98:8080',
    'http://192.168.1.100:8080',
  ];

  const [serverUrl, setServerUrl] = useState(serverOptions[1]); // Default to network IP

  const testConnection = async () => {
    setConnectionStatus('unknown');
    try {
      const response = await fetch(`${serverUrl}/`);
      if (response.ok) {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('failed');
      }
    } catch {
      setConnectionStatus('failed');
    }
  };

  props.onRender?.();

  const today = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];

  const loadCalendar = useCallback(async () => {
    if (!selectedCalendar) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${serverUrl}/${selectedCalendar.username}/${selectedCalendar.name}.ics`,
      );

      if (!response.ok) {
        if (response.status === 404) {
          setError('Calendar not found');
        } else {
          setError(`Failed to load calendar: ${response.status}`);
        }
        setEvents([]);
        return;
      }

      const icalData = await response.text();
      const parsedEvents = parseICalData(icalData);
      setEvents(parsedEvents);
    } catch {
      setError('Failed to connect to server');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCalendar, serverUrl]);

  const saveCalendar = async (eventList: CalendarEvent[]) => {
    if (!auth.isAuthenticated || !selectedCalendar) return;

    const icalData = generateICalData(eventList);
    const credentials = btoa(`${auth.username}:${auth.password}`);

    try {
      const response = await fetch(
        `${serverUrl}/${selectedCalendar.username}/${selectedCalendar.name}.ics`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'text/calendar',
          },
          body: icalData,
        },
      );

      if (!response.ok) {
        if (response.status === 401) {
          setError('Invalid credentials');
        } else if (response.status === 403) {
          setError('Permission denied');
        } else {
          setError(`Failed to save: ${response.status}`);
        }
        return false;
      }

      return true;
    } catch {
      setError('Failed to save calendar');
      return false;
    }
  };

  const generateICalData = (eventList: CalendarEvent[]): string => {
    const formatDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      const hour = date.getHours().toString().padStart(2, '0');
      const minute = date.getMinutes().toString().padStart(2, '0');
      const second = date.getSeconds().toString().padStart(2, '0');
      return `${year}${month}${day}T${hour}${minute}${second}`;
    };

    let ical = 'BEGIN:VCALENDAR\r\n';
    ical += 'VERSION:2.0\r\n';
    ical += 'PRODID:-//Simple Calendar//EN\r\n';
    ical += 'CALSCALE:GREGORIAN\r\n';

    eventList.forEach((event) => {
      ical += 'BEGIN:VEVENT\r\n';
      ical += `UID:${event.id}\r\n`;
      ical += `SUMMARY:${event.title}\r\n`;

      if (event.allDay) {
        const dateStr =
          event.start.getFullYear() +
          (event.start.getMonth() + 1).toString().padStart(2, '0') +
          event.start.getDate().toString().padStart(2, '0');
        ical += `DTSTART;VALUE=DATE:${dateStr}\r\n`;
      } else {
        ical += `DTSTART:${formatDate(event.start)}\r\n`;
        if (event.end) {
          ical += `DTEND:${formatDate(event.end)}\r\n`;
        }
      }

      ical += 'END:VEVENT\r\n';
    });

    ical += 'END:VCALENDAR\r\n';
    return ical;
  };

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const selectDate = (day: number) => {
    const selected = new Date(year, month, day);
    setSelectedDate(selected);
  };

  const addQuickEvent = async () => {
    if (mode === 'view') {
      setError('Switch to Admin mode to add events');
      return;
    }

    if (!auth.isAuthenticated) {
      setError('Please authenticate first');
      return;
    }

    const dateStr = selectedDate.toISOString().split('T')[0];
    const eventCount = events.filter(
      (e) => e.start.toISOString().split('T')[0] === dateStr,
    ).length;

    const newEvent: CalendarEvent = {
      id: Date.now().toString(),
      title: `Event ${eventCount + 1}`,
      start: new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        12,
        0,
      ),
      allDay: false,
    };

    const updatedEvents = [...events, newEvent];
    const success = await saveCalendar(updatedEvents);

    if (success) {
      setEvents(updatedEvents);
      setError('');
    }
  };

  const getEventsForDate = (day: number) => {
    const dateStr = new Date(year, month, day).toISOString().split('T')[0];
    return events.filter(
      (event) => event.start.toISOString().split('T')[0] === dateStr,
    );
  };

  const isToday = (day: number) => {
    return (
      today.getFullYear() === year &&
      today.getMonth() === month &&
      today.getDate() === day
    );
  };

  const isSelected = (day: number) => {
    return (
      selectedDate.getFullYear() === year &&
      selectedDate.getMonth() === month &&
      selectedDate.getDate() === day
    );
  };

  const renderCalendarDays = () => {
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<view key={`empty-${i}`} className="calendar-day empty" />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dayEvents = getEventsForDate(day);
      const isCurrentDay = isToday(day);
      const isSelectedDay = isSelected(day);

      days.push(
        <view
          key={day}
          className={`calendar-day ${isCurrentDay ? 'today' : ''} ${isSelectedDay ? 'selected' : ''}`}
          bindtap={() => selectDate(day)}
        >
          <text className="day-number">{day}</text>
          {dayEvents.length > 0 && (
            <view className="event-indicator">
              <text className="event-count">{dayEvents.length}</text>
            </view>
          )}
        </view>,
      );
    }

    return days;
  };

  const selectedDateEvents = getEventsForDate(selectedDate.getDate());

  const handleAuth = () => {
    if (auth.username.trim() && auth.password.trim()) {
      setAuth((prev) => ({ ...prev, isAuthenticated: true }));
      setError('');
    } else {
      setError('Please enter username and password');
    }
  };

  const logout = () => {
    setAuth({ isAuthenticated: false, username: '', password: '' });
    setMode('view');
  };

  return (
    <view className="app">
      <view className="header">
        <text className="app-title">iCal Calendar</text>
        <view className="server-info">
          <view className="server-selector">
            {serverOptions.map((url, index) => (
              <view
                key={index}
                className={`server-option ${serverUrl === url ? 'selected' : ''}`}
                bindtap={() => setServerUrl(url)}
              >
                <text>{url.replace('http://', '')}</text>
              </view>
            ))}
          </view>
          <view
            className={`connection-status ${connectionStatus}`}
            bindtap={testConnection}
          >
            <text>
              {connectionStatus === 'unknown'
                ? '🔍 Test Connection'
                : connectionStatus === 'connected'
                  ? '✅ Connected'
                  : '❌ Connection Failed'}
            </text>
          </view>
        </view>
        <view className="header-controls">
          <view className="mode-toggle">
            <view
              className={`mode-button ${mode === 'view' ? 'active' : ''}`}
              bindtap={() => setMode('view')}
            >
              <text>View</text>
            </view>
            <view
              className={`mode-button ${mode === 'admin' ? 'active' : ''}`}
              bindtap={() => setMode('admin')}
            >
              <text>Admin</text>
            </view>
          </view>
          <view className="help-button" bindtap={() => setShowHelp(!showHelp)}>
            <text>?</text>
          </view>
        </view>
      </view>

      {showHelp && (
        <view className="help-section">
          <view className="help-header">
            <text className="help-title">Quick Help</text>
            <view className="close-help" bindtap={() => setShowHelp(false)}>
              <text>✕</text>
            </view>
          </view>
          <view className="help-content">
            <text className="help-item">• Select server from top options</text>
            <text className="help-item">• Tap "Test Connection" to verify</text>
            <text className="help-item">• Switch between View/Admin modes</text>
            <text className="help-item">
              • In Admin: Use preset buttons or tap letters
            </text>
            <text className="help-item">
              • Default credentials: john/password123
            </text>
          </view>
        </view>
      )}

      {mode === 'admin' && !auth.isAuthenticated && (
        <view className="auth-section">
          <text className="section-title">Admin Authentication</text>
          <view className="auth-form">
            <view className="input-group">
              <text className="input-label">Username:</text>
              {!showUsernameInput ? (
                <view
                  className="input-display"
                  bindtap={() => {
                    setTempUsername(auth.username);
                    setShowUsernameInput(true);
                  }}
                >
                  <text>{auth.username || 'Tap to enter username'}</text>
                </view>
              ) : (
                <view className="input-editor">
                  <view className="preset-buttons">
                    <view
                      className="preset-button recommended"
                      bindtap={() => setTempUsername('john')}
                    >
                      <text>john ⭐</text>
                    </view>
                    <view
                      className="preset-button"
                      bindtap={() => setTempUsername('jane')}
                    >
                      <text>jane</text>
                    </view>
                    <view
                      className="preset-button"
                      bindtap={() => setTempUsername('admin')}
                    >
                      <text>admin</text>
                    </view>
                  </view>
                  <view className="alphabet-grid">
                    {['a', 'b', 'c', 'd', 'e', 'j', 'o', 'h', 'n'].map(
                      (letter) => (
                        <view
                          key={letter}
                          className="control-button add small"
                          bindtap={() => {
                            if (tempUsername.length < 20) {
                              setTempUsername(tempUsername + letter);
                            }
                          }}
                        >
                          <text>{letter}</text>
                        </view>
                      ),
                    )}
                  </view>
                  <view className="number-grid">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(
                      (num) => (
                        <view
                          key={num}
                          className="control-button add small"
                          bindtap={() => {
                            if (tempUsername.length < 20) {
                              setTempUsername(tempUsername + num);
                            }
                          }}
                        >
                          <text>{num}</text>
                        </view>
                      ),
                    )}
                  </view>
                  <view className="input-controls">
                    <view
                      className="control-button delete"
                      bindtap={() => {
                        setTempUsername(tempUsername.slice(0, -1));
                      }}
                    >
                      <text>⌫</text>
                    </view>
                    <view
                      className="control-button clear"
                      bindtap={() => setTempUsername('')}
                    >
                      <text>Clear</text>
                    </view>
                  </view>
                  <view className="input-display active">
                    <text>{tempUsername || '_'}</text>
                  </view>
                  <view className="input-actions">
                    <view
                      className="button cancel"
                      bindtap={() => {
                        setShowUsernameInput(false);
                        setTempUsername('');
                      }}
                    >
                      <text>Cancel</text>
                    </view>
                    <view
                      className="button save"
                      bindtap={() => {
                        setAuth((prev) => ({
                          ...prev,
                          username: tempUsername,
                        }));
                        setShowUsernameInput(false);
                        setTempUsername('');
                      }}
                    >
                      <text>Save</text>
                    </view>
                  </view>
                </view>
              )}
            </view>
            <view className="input-group">
              <text className="input-label">Password:</text>
              {!showPasswordInput ? (
                <view
                  className="input-display"
                  bindtap={() => {
                    setTempPassword(auth.password);
                    setShowPasswordInput(true);
                  }}
                >
                  <text>
                    {auth.password ? '••••••••' : 'Tap to enter password'}
                  </text>
                </view>
              ) : (
                <view className="input-editor">
                  <view className="preset-buttons">
                    <view
                      className="preset-button recommended"
                      bindtap={() => setTempPassword('password123')}
                    >
                      <text>password123 ⭐</text>
                    </view>
                    <view
                      className="preset-button"
                      bindtap={() => setTempPassword('admin123')}
                    >
                      <text>admin123</text>
                    </view>
                  </view>
                  <view className="alphabet-grid">
                    {['p', 'a', 's', 'w', 'o', 'r', 'd', '1', '2', '3'].map(
                      (char) => (
                        <view
                          key={char}
                          className="control-button add small"
                          bindtap={() => {
                            if (tempPassword.length < 20) {
                              setTempPassword(tempPassword + char);
                            }
                          }}
                        >
                          <text>{char}</text>
                        </view>
                      ),
                    )}
                  </view>
                  <view className="number-grid">
                    {['4', '5', '6', '7', '8', '9', '0', '@', '.', '_'].map(
                      (char) => (
                        <view
                          key={char}
                          className="control-button add small"
                          bindtap={() => {
                            if (tempPassword.length < 20) {
                              setTempPassword(tempPassword + char);
                            }
                          }}
                        >
                          <text>{char}</text>
                        </view>
                      ),
                    )}
                  </view>
                  <view className="input-controls">
                    <view
                      className="control-button delete"
                      bindtap={() => {
                        setTempPassword(tempPassword.slice(0, -1));
                      }}
                    >
                      <text>⌫</text>
                    </view>
                    <view
                      className="control-button clear"
                      bindtap={() => setTempPassword('')}
                    >
                      <text>Clear</text>
                    </view>
                  </view>
                  <view className="input-display active">
                    <text>
                      {tempPassword ? '•'.repeat(tempPassword.length) : '_'}
                    </text>
                  </view>
                  <view className="input-actions">
                    <view
                      className="button cancel"
                      bindtap={() => {
                        setShowPasswordInput(false);
                        setTempPassword('');
                      }}
                    >
                      <text>Cancel</text>
                    </view>
                    <view
                      className="button save"
                      bindtap={() => {
                        setAuth((prev) => ({
                          ...prev,
                          password: tempPassword,
                        }));
                        setShowPasswordInput(false);
                        setTempPassword('');
                      }}
                    >
                      <text>Save</text>
                    </view>
                  </view>
                </view>
              )}
            </view>
            <view className="auth-buttons">
              <view className="button auth-button" bindtap={handleAuth}>
                <text>Login</text>
              </view>
            </view>
          </view>
        </view>
      )}

      {mode === 'admin' && auth.isAuthenticated && (
        <view className="admin-info">
          <text>Logged in as: {auth.username}</text>
          <view className="button logout-button" bindtap={logout}>
            <text>Logout</text>
          </view>
        </view>
      )}

      <view className="calendar-selector">
        <text className="section-title">Calendar:</text>
        <view className="calendar-options">
          {availableCalendars.map((cal, index) => (
            <view
              key={index}
              className={`calendar-option ${selectedCalendar === cal ? 'selected' : ''}`}
              bindtap={() => setSelectedCalendar(cal)}
            >
              <text>
                {cal.username}/{cal.name}
              </text>
            </view>
          ))}
        </view>
      </view>

      {error && (
        <view className="error-message">
          <text>{error}</text>
        </view>
      )}

      {loading && (
        <view className="loading-message">
          <text>Loading calendar...</text>
        </view>
      )}

      <view className="calendar-header">
        <view className="nav-button" bindtap={previousMonth}>
          <text>‹</text>
        </view>
        <text className="month-year">
          {monthNames[month]} {year}
        </text>
        <view className="nav-button" bindtap={nextMonth}>
          <text>›</text>
        </view>
      </view>

      <view className="weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <text key={day} className="weekday">
            {day}
          </text>
        ))}
      </view>

      <view className="calendar-grid">{renderCalendarDays()}</view>

      <view className="selected-date-section">
        <view className="selected-date-header">
          <text className="selected-date-title">
            {selectedDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </text>
          {mode === 'admin' && auth.isAuthenticated && (
            <view className="add-event-button" bindtap={addQuickEvent}>
              <text>+</text>
            </view>
          )}
        </view>

        <view className="events-list">
          {selectedDateEvents.length === 0 ? (
            <text className="no-events">No events</text>
          ) : (
            selectedDateEvents.map((event) => (
              <view key={event.id} className="event-item">
                <text className="event-title">{event.title}</text>
                <text className="event-time">
                  {event.allDay
                    ? 'All day'
                    : event.start.toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true,
                      })}
                </text>
              </view>
            ))
          )}
        </view>
      </view>
    </view>
  );
}
