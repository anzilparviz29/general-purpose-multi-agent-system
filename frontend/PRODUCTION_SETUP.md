# Environment Configuration for Production

## Problem
The frontend was getting CORS errors when trying to fetch from the backend API in production because:
1. Frontend is deployed on Vercel
2. Backend needs to be deployed separately (or locally during development)
3. Cross-origin requests were being blocked

## Solution
Implemented an API proxy pattern using Next.js API routes.

## How It Works

### Development
- Frontend runs on `localhost:3000`
- Backend runs on `localhost:3001`
- Direct API calls to backend: `http://localhost:3001/robotic-arms`

### Production
- Frontend deployed on Vercel
- API requests go through Next.js proxy: `/api/proxy/robotic-arms`
- Proxy forwards requests to actual backend server
- No CORS issues because proxy runs on same domain

## Setup Instructions

### 1. Configure Environment Variables on Vercel

Go to your Vercel project settings → Environment Variables and add:

```
BACKEND_API_URL=https://your-backend-url.com
NEXT_PUBLIC_API_URL=/api/proxy
```

### 2. Deploy Your Backend

Your NestJS backend needs to be deployed to a publicly accessible URL. Options:

#### Option A: Deploy to Railway/Render/Heroku
1. Create account on Railway.app (or similar)
2. Connect your GitHub repo (backend folder)
3. Railway will auto-detect NestJS
4. Get the deployment URL (e.g., `https://your-app.railway.app`)
5. Add this URL to Vercel environment variables

#### Option B: Use Vercel for Backend Too
1. Create separate Vercel project for backend
2. Configure build settings for NestJS
3. Use the backend deployment URL in frontend env vars

#### Option C: Keep Backend Local (Development Only)
- Use ngrok or similar to expose local backend
- Not recommended for production

### 3. Update CORS on Backend

Make sure your NestJS backend allows requests from your Vercel domain:

```typescript
// backend/src/main.ts
app.enableCors({
  origin: [
    'http://localhost:3000',
    'https://your-frontend.vercel.app'
  ],
  credentials: true,
});
```

### 4. Test the Setup

After deploying:

```bash
# Check if proxy is working
curl https://your-frontend.vercel.app/api/proxy/robotic-arms

# Check backend directly
curl https://your-backend.com/robotic-arms
```

## Files Modified

1. **`.env.production`** - Production environment variables
2. **`app/api/proxy/[...path]/route.ts`** - API proxy route handler
3. **`lib/api/client.ts`** - Updated to use proxy in production

## Verification

After deployment, check the browser console:
- ✅ Should see successful API calls
- ✅ No CORS errors
- ✅ Data loads correctly

## Troubleshooting

### Issue: Still getting CORS errors
- Verify `BACKEND_API_URL` is set correctly in Vercel
- Check backend CORS configuration
- Ensure backend is publicly accessible

### Issue: 500 errors from proxy
- Check backend is running and accessible
- Verify `BACKEND_API_URL` environment variable
- Check Vercel function logs

### Issue: Data not loading
- Open Network tab in DevTools
- Check if requests go to `/api/proxy/...`
- Verify response from proxy route
- Check backend logs for errors

## Next Steps

1. Deploy backend to Railway/Render
2. Update `BACKEND_API_URL` in Vercel environment variables
3. Redeploy frontend on Vercel
4. Test all API endpoints
