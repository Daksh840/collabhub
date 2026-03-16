# CollabHub API Documentation

## Base URL

```
Development: http://localhost:3001/api/v1
Production:  https://api.collabhub.com/api/v1
```

## Authentication

All protected endpoints require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <supabase_access_token>
```

---

## Endpoints

### Auth

| Method | Path                    | Auth | Description                  |
|--------|-------------------------|------|------------------------------|
| POST   | `/auth/register`        | No   | Register a new user          |
| POST   | `/auth/login`           | No   | Login with email/password    |
| POST   | `/auth/login/otp`       | No   | Login with phone OTP         |
| POST   | `/auth/login/google`    | No   | Login with Google OAuth      |
| POST   | `/auth/logout`          | Yes  | Logout / invalidate session  |
| POST   | `/auth/refresh`         | Yes  | Refresh access token         |

### Users

| Method | Path                    | Auth | Description                    |
|--------|-------------------------|------|--------------------------------|
| GET    | `/users/me`             | Yes  | Get current user profile       |
| PUT    | `/users/me`             | Yes  | Update current user profile    |
| GET    | `/users/me/influencer`  | Yes  | Get influencer sub-profile     |
| PUT    | `/users/me/influencer`  | Yes  | Update influencer sub-profile  |
| GET    | `/users/me/brand`       | Yes  | Get brand sub-profile          |
| PUT    | `/users/me/brand`       | Yes  | Update brand sub-profile       |
| GET    | `/users/:id`            | No   | Get public user profile        |

### Campaigns

| Method | Path                            | Auth | Description                    |
|--------|---------------------------------|------|--------------------------------|
| GET    | `/campaigns`                    | No   | List campaigns (with filters)  |
| GET    | `/campaigns/:id`                | No   | Get campaign details           |
| POST   | `/campaigns`                    | Yes  | Create campaign (brand only)   |
| PUT    | `/campaigns/:id`                | Yes  | Update campaign                |
| DELETE | `/campaigns/:id`                | Yes  | Delete / cancel campaign       |
| POST   | `/campaigns/:id/apply`          | Yes  | Apply to campaign (influencer) |
| GET    | `/campaigns/:id/applications`   | Yes  | List applications (brand only) |

### Payments

| Method | Path                            | Auth | Description                        |
|--------|---------------------------------|------|------------------------------------|
| POST   | `/payments/create-intent`       | Yes  | Create Stripe PaymentIntent        |
| POST   | `/payments/confirm`             | Yes  | Confirm payment                    |
| GET    | `/payments/history`             | Yes  | Get payment history                |
| POST   | `/payments/connect/onboard`     | Yes  | Start Stripe Connect onboarding    |
| POST   | `/payments/webhooks/stripe`     | No   | Stripe webhook handler             |

### Messages

| Method | Path                                    | Auth | Description                |
|--------|-----------------------------------------|------|----------------------------|
| GET    | `/messages/conversations`               | Yes  | List conversations         |
| GET    | `/messages/conversations/:id`           | Yes  | Get conversation messages   |
| POST   | `/messages/conversations`               | Yes  | Create new conversation     |
| POST   | `/messages/conversations/:id/messages`  | Yes  | Send message               |
| PATCH  | `/messages/conversations/:id/read`      | Yes  | Mark conversation as read   |

### Notifications

| Method | Path                              | Auth | Description                |
|--------|-----------------------------------|------|----------------------------|
| GET    | `/notifications`                  | Yes  | List notifications         |
| PATCH  | `/notifications/:id/read`         | Yes  | Mark notification as read  |
| PATCH  | `/notifications/read-all`         | Yes  | Mark all as read           |
| POST   | `/notifications/register-token`   | Yes  | Register push token        |

### AI

| Method | Path                        | Auth | Description                          |
|--------|-----------------------------|------|--------------------------------------|
| POST   | `/ai/match-influencers`     | Yes  | AI-powered influencer matching       |
| POST   | `/ai/generate-media-kit`    | Yes  | Generate AI media kit for influencer |
| POST   | `/ai/suggest-campaign`      | Yes  | AI campaign suggestions for brand    |

---

## Error Response Format

```json
{
  "error": {
    "message": "Human-readable error message",
    "stack": "Stack trace (development only)"
  }
}
```

## Pagination

List endpoints support pagination via query params:
- `page` (default: 1)
- `pageSize` (default: 20, max: 100)

Response includes:
```json
{
  "data": [],
  "total": 42,
  "page": 1,
  "pageSize": 20,
  "totalPages": 3
}
```
