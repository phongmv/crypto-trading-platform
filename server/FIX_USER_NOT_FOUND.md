# Fix "User not found" Error

## Problem
You're getting: `{"success": false, "error": "User not found"}`

## Cause
There's no user with ID 1 in your database.

## Solution (2 Steps)

### Step 1: Create Test User
```bash
cd server
npm run seed
```

You'll see:
```
✅ Test user created successfully!
   Email: test@example.com
   Password: password123
   User ID: 1
   Balance: 10000
```

### Step 2: Use Correct URL in Postman

**❌ WRONG:**
```
http://localhost:5001/api/balance/1?userId=1
```

**✅ CORRECT:**
```
http://localhost:5000/api/balance/1
```

Notice:
- Port is `5000` (not 5001)
- No `?userId=1` query parameter
- UserID is in the URL path: `/balance/1`

## Test It

In Postman:
- **Method:** GET
- **URL:** `http://localhost:5000/api/balance/1`
- Click Send

You should get:
```json
{
  "success": true,
  "balance": "10000"
}
```

## Port Issue

If you changed your port to 5001, update it in `.env`:
```env
PORT=5000
```

Then restart server with `npm run dev`

## Done!

Now you can test all endpoints with user ID 1.

