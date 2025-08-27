# iCal Calendar App

A lightweight calendar application built with Lynx.js that integrates with your iCal server for multiplatform calendar management.

## Features

### View Mode (Default)
- **Public Calendar Access**: View any public calendar without authentication
- **Clean Interface**: Simple, uncluttered design following KISS principles
- **Month Navigation**: Easy navigation between months
- **Calendar Switching**: Switch between different user calendars
- **Event Display**: Shows events from iCal server with proper time formatting
- **Today Highlight**: Current date is clearly marked
- **Event Indicators**: Visual dots show days with events
- **Responsive Design**: Works on mobile and desktop

### Admin Mode
- **Authenticated Access**: HTTP Basic Auth for calendar management
- **Event Creation**: Add new events directly to the server
- **Real-time Sync**: Changes are immediately saved to the iCal server
- **Secure Authentication**: Credentials handled securely
- **Permission Control**: Only authenticated users can modify calendars

## Getting Started

First, install the dependencies:

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
```

Scan the QR code in the terminal with your Lynx Explorer app to see the result on mobile, or visit the provided URL for web preview.

## Server Integration

This app connects to your Go iCal server with the following endpoints:
- `GET /{username}/{calendar}.ics` - View public calendars
- `PUT /{username}/{calendar}.ics` - Update calendars (authenticated)

## Usage

### View Mode (Default)
1. **Select Calendar**: Choose from available calendars (john/work, jane/personal, etc.)
2. **Navigate Months**: Use arrow buttons to browse different months
3. **View Events**: Click any date to see events for that day
4. **Event Details**: See event titles and times from the iCal data

### Admin Mode
1. **Switch to Admin**: Toggle the Admin mode in the header
2. **Authenticate**: Enter your username and password for HTTP Basic Auth
3. **Add Events**: Click the "+" button to add quick events
4. **Auto-Save**: Events are automatically saved to the iCal server

## Available Calendars

The app comes pre-configured with these example calendars:
- `john/work` - John's work calendar
- `jane/personal` - Jane's personal calendar  
- `team/meetings` - Team meetings calendar

You can modify the `availableCalendars` array in `App.tsx` to add your own calendars.

## Built With

- [Lynx.js](https://lynx-js.com) - Multiplatform app framework
- TypeScript - Type safety
- iCal Parser - Custom iCalendar format parsing
- HTTP Basic Auth - Secure authentication
- Modern CSS - Clean styling with CSS variables

## Project Structure

```
src/
├── App.tsx       # Main calendar component
├── App.css       # Styles
├── index.tsx     # Entry point
└── rspeedy-env.d.ts
```

## Development

The app integrates directly with your iCal server using native fetch APIs. Features include:

### Current Implementation
- iCalendar format parsing (VEVENT, DTSTART, DTEND, SUMMARY)
- HTTP Basic Authentication for admin operations
- Real-time server synchronization
- Error handling for network and auth issues
- Simple prompt-based input for credentials

### Server Requirements
Your iCal server should be running and accessible with:
- Public read access for calendar viewing
- HTTP Basic Auth for calendar updates
- Proper CORS headers for web clients

### Extending the App
- **Event Editing**: Add edit/delete functionality to existing events
- **Better Input**: Implement proper form inputs for Lynx.js
- **Calendar Management**: Add/remove calendar endpoints
- **Offline Support**: Cache calendars locally
- **Event Categories**: Color coding and filtering
- **Recurring Events**: Support for RRULE parsing

## License

MIT