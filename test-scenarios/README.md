# Documentation File Scenario

This file should trigger **Documentation Bot** selection.

## Overview

This is a comprehensive documentation file that explains the project structure, setup instructions, and usage examples.

## Installation

```bash
npm install
npm run build
npm start
```

## Configuration

The application requires the following environment variables:

- `DATABASE_URL` - Connection string for the database
- `JWT_SECRET` - Secret key for JWT token generation
- `API_KEY` - API key for external services

## Usage Examples

### Basic Usage

```javascript
const app = require('./app');
app.listen(3000, () => {
  console.log('Server running on port 3000');
});
```

### Advanced Configuration

```javascript
const config = {
  database: {
    host: 'localhost',
    port: 5432,
    name: 'myapp'
  },
  security: {
    jwtSecret: process.env.JWT_SECRET,
    bcryptRounds: 12
  }
};
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | Get all users |
| POST | `/api/users` | Create new user |
| PUT | `/api/users/:id` | Update user |
| DELETE | `/api/users/:id` | Delete user |

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check if database server is running
   - Verify connection string format
   - Ensure database exists

2. **Authentication Issues**
   - Verify JWT secret is set
   - Check token expiration
   - Validate user credentials

## Contributing

Please read our contributing guidelines before submitting pull requests.

## License

MIT License - see LICENSE file for details.

---

This file should trigger Documentation Bot selection because:
- File extension is .md (markdown)
- Contains documentation patterns
- Has README in filename





