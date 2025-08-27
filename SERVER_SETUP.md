# Server Setup & Deployment Guide

This guide explains how to set up and connect your Lynx.js calendar app with your Go iCal server.

## Prerequisites

- Go iCal server running (from your previous implementation)
- Node.js 18+ installed
- Lynx Explorer app (for mobile testing)

## Server Configuration

### 1. iCal Server Setup

Ensure your Go iCal server is running with these endpoints:
- `GET /{username}/{calendar}.ics` - Public calendar access
- `PUT /{username}/{calendar}.ics` - Authenticated calendar updates
- `GET /` - Serves your Lynx app

### 2. CORS Configuration

Your Go server needs CORS headers for web access. Add these headers to your HTTP responses:

```go
w.Header().Set("Access-Control-Allow-Origin", "*")
w.Header().Set("Access-Control-Allow-Methods", "GET, PUT, OPTIONS")
w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
```

### 3. Sample Calendar Data

Create some test calendars in your `calendars/` directory:

```
calendars/
├── john/
│   └── work.ics
├── jane/
│   └── personal.ics
└── team/
    └── meetings.ics
```

Sample `john/work.ics` content:
```ical
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Example Corp//CalDAV Client//EN
CALSCALE:GREGORIAN
BEGIN:VEVENT
UID:20241225T120000Z-001@example.com
DTSTART:20241225T120000Z
DTEND:20241225T130000Z
SUMMARY:Team Standup
DESCRIPTION:Daily team standup meeting
END:VEVENT
BEGIN:VEVENT
UID:20241226T140000Z-002@example.com
DTSTART;VALUE=DATE:20241226
SUMMARY:Project Deadline
END:VEVENT
END:VCALENDAR
```

## Deployment Options

### Option 1: Serve from iCal Server

1. Build the Lynx app:
```bash
cd missing-minutes
npm run build
```

2. Copy the built files to your Go server's static directory:
```bash
cp dist/* /path/to/your/go-server/static/
```

3. Update your Go server to serve the Lynx app at `/`:
```go
http.Handle("/", http.FileServer(http.Dir("./static/")))
```

### Option 2: Separate Deployment

1. Deploy the calendar app to a separate server
2. Update the API endpoints in `App.tsx` to point to your iCal server:

```typescript
const API_BASE_URL = 'https://your-ical-server.com';

// In loadCalendar function:
const response = await fetch(
  `${API_BASE_URL}/${selectedCalendar.username}/${selectedCalendar.name}.ics`,
);

// In saveCalendar function:
const response = await fetch(
  `${API_BASE_URL}/${selectedCalendar.username}/${selectedCalendar.name}.ics`,
  // ... rest of the config
);
```

## User Management

### 1. Users Configuration

Create a `users.json` file in your Go server directory:
```json
{
  "john": "password123",
  "jane": "securepass456",
  "admin": "admin123"
}
```

### 2. Calendar Access

- **View Mode**: No authentication required
- **Admin Mode**: Requires valid username/password from `users.json`
- Users can only modify their own calendars (enforced by server)

## Testing the Integration

### 1. Local Development

1. Start your Go iCal server:
```bash
cd /path/to/ical-server
go run main.go
```

2. Start the Lynx development server:
```bash
cd missing-minutes
npm run dev
```

3. The Lynx app will try to connect to your iCal server endpoints

### 2. Mobile Testing

1. Scan the QR code from the Lynx dev server with Lynx Explorer
2. Test calendar switching and event viewing
3. Switch to Admin mode and test authentication
4. Try adding events and verify they're saved to the server

## Customization

### Adding New Calendars

Update the `availableCalendars` array in `App.tsx`:

```typescript
const [availableCalendars] = useState<Calendar[]>([
  { username: 'john', name: 'work' },
  { username: 'john', name: 'personal' },
  { username: 'jane', name: 'personal' },
  { username: 'team', name: 'meetings' },
  { username: 'marketing', name: 'campaigns' },
]);
```

### Server-Side Calendar Discovery

For dynamic calendar discovery, add this endpoint to your Go server:

```go
func listCalendars(w http.ResponseWriter, r *http.Request) {
    username := r.URL.Query().Get("user")
    
    calendars := []map[string]string{}
    
    // Read calendars directory
    files, _ := ioutil.ReadDir(fmt.Sprintf("calendars/%s/", username))
    for _, file := range files {
        if strings.HasSuffix(file.Name(), ".ics") {
            name := strings.TrimSuffix(file.Name(), ".ics")
            calendars = append(calendars, map[string]string{
                "username": username,
                "name": name,
            })
        }
    }
    
    w.Header().Set("Content-Type", "application/json")
    json.NewEncoder(w).Encode(calendars)
}
```

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure your Go server sets proper CORS headers
2. **Authentication Failures**: Check `users.json` format and credentials
3. **404 Calendar Not Found**: Verify calendar files exist in correct directory structure
4. **Parse Errors**: Ensure iCal files have valid VEVENT blocks

### Debug Mode

Add debug logging to your Go server:

```go
log.Printf("Request: %s %s", r.Method, r.URL.Path)
log.Printf("Auth header: %s", r.Header.Get("Authorization"))
```

### Network Testing

Test your endpoints directly:

```bash
# View calendar
curl http://localhost:8080/john/work.ics

# Update calendar (with auth)
curl -X PUT \
  -H "Authorization: Basic am9objpwYXNzd29yZDEyMw==" \
  -H "Content-Type: text/calendar" \
  -d @test-calendar.ics \
  http://localhost:8080/john/work.ics
```

## Security Considerations

1. **HTTPS**: Use HTTPS in production
2. **Strong Passwords**: Enforce strong passwords in `users.json`
3. **Rate Limiting**: Add rate limiting to prevent abuse
4. **Input Validation**: Validate iCal data before saving
5. **Directory Traversal**: Prevent path traversal attacks in calendar names

## Performance

For better performance:
1. **Caching**: Add HTTP caching headers to calendar responses
2. **Compression**: Enable gzip compression
3. **CDN**: Consider using a CDN for static assets
4. **Database**: For large deployments, consider storing events in a database instead of files

## Production Checklist

- [ ] CORS headers configured
- [ ] HTTPS enabled
- [ ] Strong authentication passwords
- [ ] Error handling implemented
- [ ] Logging configured
- [ ] Backup strategy for calendar files
- [ ] Rate limiting enabled
- [ ] Input validation active
- [ ] Performance monitoring setup