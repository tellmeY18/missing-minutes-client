# Troubleshooting Guide

This guide helps resolve common issues when connecting the Lynx.js calendar app to your iCal server.

## Quick Fixes

### 1. Connection Failed Error
**Error**: `❌ Connection Failed` or fetch errors in Lynx Explorer

**Solutions**:
- Tap different server options in the app header to test connectivity
- Ensure your Go iCal server is running on the correct port
- Check network connectivity between devices

### 2. Java IllegalArgumentException
**Error**: `Expected URL scheme 'http' or 'https' but no colon was found`

**Fixed**: This issue has been resolved by using absolute URLs instead of relative paths.

### 3. CORS Errors
**Error**: Cross-origin request blocked

**Solution**: Add CORS headers to your Go server:
```go
w.Header().Set("Access-Control-Allow-Origin", "*")
w.Header().Set("Access-Control-Allow-Methods", "GET, PUT, OPTIONS")
w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")

// Handle preflight requests
if r.Method == "OPTIONS" {
    w.WriteHeader(http.StatusOK)
    return
}
```

## Network Configuration

### Finding Your Server IP

1. **On your server machine**, find the IP address:
   ```bash
   # Linux/Mac
   ifconfig | grep "inet "
   
   # Windows
   ipconfig
   ```

2. **Update server options** in the app by modifying `src/App.tsx`:
   ```typescript
   const serverOptions = [
     'http://localhost:8080',
     'http://YOUR_IP_HERE:8080',  // Replace with your IP
     'http://10.226.214.98:8080',
   ];
   ```

### Port Configuration

Default port is 8080. If using a different port:
1. Update server options in `App.tsx`
2. Ensure firewall allows the port
3. Test with `curl http://YOUR_IP:YOUR_PORT/`

## Server Setup Verification

### 1. Test Server Endpoints

```bash
# Test root endpoint
curl http://10.226.214.98:8080/

# Test calendar endpoint
curl http://10.226.214.98:8080/john/work.ics

# Test with authentication
curl -X PUT \
  -H "Authorization: Basic am9objpwYXNzd29yZDEyMw==" \
  -H "Content-Type: text/calendar" \
  -d "BEGIN:VCALENDAR..." \
  http://10.226.214.98:8080/john/work.ics
```

### 2. Directory Structure

Ensure your server has this structure:
```
your-server/
├── main.go
├── users.json
└── calendars/
    ├── john/
    │   └── work.ics
    ├── jane/
    │   └── personal.ics
    └── team/
        └── meetings.ics
```

### 3. Sample users.json
```json
{
  "john": "password123",
  "jane": "securepass456",
  "admin": "admin123"
}
```

## Common Issues & Solutions

### Authentication Problems

**Issue**: `401 Unauthorized` or `403 Forbidden`
**Solutions**:
- Verify credentials in `users.json`
- Check username/password in app
- Ensure user can only edit their own calendars

### Calendar Not Found

**Issue**: `404 Not Found` when loading calendars
**Solutions**:
- Create calendar files in correct directory structure
- Verify file permissions (readable by server)
- Check calendar names match exactly

### Parse Errors

**Issue**: Events not displaying correctly
**Solutions**:
- Validate iCal format in `.ics` files
- Ensure VEVENT blocks are properly formatted
- Check date formats (YYYYMMDD or YYYYMMDDTHHMMSS)

## Development Testing

### 1. Local Testing Setup

```bash
# Terminal 1: Start Go server
cd your-ical-server
go run main.go

# Terminal 2: Start Lynx dev server
cd missing-minutes
npm run dev
```

### 2. Mobile Testing

1. Ensure both devices are on same network
2. Use network IP (not localhost) in server options
3. Scan QR code with Lynx Explorer
4. Test connection using the "🔍 Test Connection" button

### 3. Debug Mode

Add logging to your Go server:
```go
func main() {
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        log.Printf("Request: %s %s from %s", r.Method, r.URL.Path, r.RemoteAddr)
        // ... your handler code
    })
}
```

## Network Troubleshooting

### Firewall Issues

**Windows**:
```cmd
netsh advfirewall firewall add rule name="iCal Server" dir=in action=allow protocol=TCP localport=8080
```

**Linux**:
```bash
sudo ufw allow 8080
```

**macOS**:
```bash
sudo pfctl -f /etc/pf.conf
```

### Network Connectivity

Test connectivity from mobile device:
```bash
# On mobile device (if possible)
ping 10.226.214.98
telnet 10.226.214.98 8080
```

## Error Code Reference

| Error | Description | Solution |
|-------|-------------|----------|
| 404 | Calendar not found | Check file exists in calendars/ directory |
| 401 | Authentication failed | Verify username/password in users.json |
| 403 | Permission denied | User trying to edit wrong calendar |
| 500 | Server error | Check server logs for details |
| CORS | Cross-origin blocked | Add CORS headers to server |

## Performance Tips

1. **Cache Headers**: Add caching to reduce server load
2. **Compression**: Enable gzip compression
3. **Connection Pooling**: Reuse HTTP connections
4. **File Watching**: Auto-reload calendars when files change

## Getting Help

If issues persist:

1. **Check Server Logs**: Look for error messages in your Go server output
2. **Network Analysis**: Use browser dev tools to inspect failed requests
3. **Version Check**: Ensure you're using compatible versions of Lynx.js
4. **Test Isolation**: Try with minimal iCal files to isolate parsing issues

## Advanced Configuration

### Custom Server URLs

For production deployment, update the server options:
```typescript
const serverOptions = [
  'https://your-domain.com',
  'https://calendar-api.your-domain.com',
  'http://localhost:8080',  // Keep for development
];
```

### HTTPS Configuration

For production, use HTTPS:
1. Obtain SSL certificate
2. Configure Go server for TLS
3. Update app server options to use https://
4. Test certificate validity

Remember to rebuild and redeploy after any configuration changes:
```bash
npm run build
```
