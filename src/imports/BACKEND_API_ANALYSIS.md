# OFIJAN Backend API - Complete Analysis

**Document Version:** 1.0  
**Generated:** May 5, 2026  
**Backend:** Laravel (ofijan-backend)  
**Base URL:** `http://localhost:8000/api`

---

## 1. GLOBAL CONFIGURATION

| Setting | Value |
|---------|-------|
| Base URL | `http://localhost:8000/api` |
| Content-Type | `application/json` |
| Authentication | Bearer Token (Laravel Sanctum) |
| Token Lifetime | 2 hours |
| Rate Limit (Login) | 5 attempts per minute |
| Rate Limit (Register) | 3 attempts per minute |

---

## 2. AUTHENTICATION APIs

### 2.1 Public Endpoints (No Auth Required)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| POST | `/register` | Student registration | `{ name, email, password, telegram_username? }` |
| POST | `/login` | Login and obtain token | `{ email, password }` |
| POST | `/forgot-password` | Reset password email | `{ email }` |
| POST | `/reset-password` | Perform password reset | `{ token, email, password }` |
| GET | `/auth/google` | Google OAuth redirect | - |
| GET | `/auth/google/callback` | Google OAuth callback | - |

### 2.2 Authenticated Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/profile` | Get logged-in user profile |
| PUT | `/profile` | Update name, bio, telegram |
| POST | `/change-password` | Change user password |
| POST | `/logout` | Revoke current token |
| POST | `/logout-all` | Revoke all tokens |

### 2.3 Authentication Flow

```
1. REGISTER
   POST /api/register
   Request: { name, email, password, telegram_username? }
   Response: { user, token, token_type: "Bearer" }

2. LOGIN
   POST /api/login
   Request: { email, password }
   Response: { 
     success: true,
     user: { id, name, email, role, is_active, ... },
     token: "<bearer_token>",
     token_type: "Bearer",
     must_change_password: boolean
   }

3. AUTHENTICATED REQUESTS
   Header: Authorization: Bearer <token>

4. LOGOUT
   POST /api/logout
   Header: Authorization: Bearer <token>
```

### 2.4 User Roles

| Role | Slug | Capabilities |
|------|------|--------------|
| Student | `student` | Attempt exams, view results, study mode |
| Teacher | `teacher` | Create exams, manage students, view results |
| Encoder | `encoder` | Content creation, question management |
| Admin | `admin` | Full system control |

---

## 3. EXAM APIs

### 3.1 Public Exam Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/exams/public` | List all public exams (paginated) |
| GET | `/exams/public/categories` | List exam categories |
| GET | `/exams/public/category/{id}` | Exams by category |
| GET | `/exams/public/{id}` | Specific exam details |
| GET | `/exams/public/{id}/questions` | Get exam questions with options |
| GET | `/exams/daily-quizzes` | Active daily quizzes |
| GET | `/exam-categories` | List all categories |
| GET | `/exam-categories/{id}` | Category details |
| GET | `/exam-categories/{id}/exams` | Exams in category |

### 3.2 Exam Response Structure

**Exam Object:**
```json
{
  "id": 1,
  "exam_title": "Mathematics Final Assessment",
  "total_time": 60,
  "category": {
    "id": 1,
    "category_name": "Mathematics"
  },
  "question_count": 50,
  "created_at": "2026-05-01T10:00:00Z"
}
```

**Question Structure:**
```json
{
  "id": 101,
  "order_number": 1,
  "points": 1,
  "question": {
    "id": 101,
    "question_text": "What is 2 + 2?",
    "question_type": "multiple_choice",
    "topic": { "id": 1, "topic_name": "Basic Arithmetic" },
    "passage": { "id": 1, "title": "Math Basics", "content": "..." },
    "options": [
      { "id": 201, "option_text": "3" },
      { "id": 202, "option_text": "4" },
      { "id": 203, "option_text": "5" }
    ]
  }
}
```

### 3.3 Question Types

| Type | Description | Answer Format |
|------|-------------|---------------|
| `multiple_choice` | MCQ with options | `selected_option_id` |
| `true_false` | True/False question | `selected_option_id` |
| `essay` | Long-form answer | `answer_text` (manual grading) |
| `blank` | Fill in the blank | `answer_text` (auto-checked) |
| `matching` | Match pairs | JSON in `answer_text` |

---

## 4. EXAM ATTEMPT/SESSION APIs

### 4.1 Attempt Lifecycle Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/exams/public/{id}/start` | Required | Start new exam attempt |
| POST | `/exams/public/attempt/{id}/submit` | Required | Submit completed exam |
| GET | `/student/exam-attempts` | Student | My exam history |
| GET | `/student/answers` | Student | My detailed answers |
| POST | `/student/answers/submit` | Student | Submit single answer |

### 4.2 Exam Flow Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    EXAM FLOW LIFECYCLE                      │
└─────────────────────────────────────────────────────────────┘

1. FETCH EXAM
   GET /api/exams/public/{id}
   → Returns exam metadata (title, time, question_count)

2. FETCH QUESTIONS
   GET /api/exams/public/{id}/questions
   → Returns questions array with options
   → May include limit_info for non-premium users

3. START ATTEMPT
   POST /api/exams/public/{id}/start
   Headers: Authorization: Bearer <token>
   Body: { mode?: "study" | "test" | "gaming", password?: string }
   
   Response: {
     attempt: { id, exam_id, total_questions, status, start_time },
     remaining_attempts: number,
     access_info: { question_limit, questions_accessible, total_questions }
   }

4. ANSWER QUESTIONS (Study Mode - Immediate Feedback)
   POST /api/student/answers/submit
   Body: {
     attempt_id: number,
     question_id: number,
     selected_option?: string,
     answer_text?: string
   }
   
   Response (Study Mode): {
     feedback: {
       is_correct: boolean,
       correct_answer: string,
       explanation: string,
       points_earned: number
     }
   }

5. SUBMIT EXAM
   POST /api/exams/public/attempt/{attempt_id}/submit
   Body: {
     answers: [
       { question_id, selected_option_id?, answer_text? }
     ],
     time_taken: number (seconds)
   }
   
   Response: {
     result: {
       score: number,
       correct_answers: number,
       wrong_answers: number,
       skipped_answers: number,
       total_questions: number
     }
   }
```

### 4.3 Attempt Status Values

| Status | Description |
|--------|-------------|
| `started` | Attempt created, exam in progress |
| `in_progress` | Questions being answered |
| `completed` | Exam submitted, scored |
| `expired` | Time limit exceeded |
| `abandoned` | User left without submitting |

---

## 5. ACCESS RESTRICTIONS & PREMIUM RULES

### 5.1 User Type Limitations

| Feature | Guest | Free User | Premium User |
|---------|-------|-----------|--------------|
| Public Exams | Limited questions | Limited questions | Full access |
| Quiz/Gaming Exams | ❌ | ❌ | ✅ |
| Daily Attempts | System limit | System limit | Unlimited |
| Question Limit | Guest limit | Non-premium limit | Unlimited (-1) |
| Exam History | Session only | Saved | Saved |

### 5.2 Premium Check Logic

```javascript
// Backend checks subscription status
const isPremium = user.subscriptions()
  .where('status', 'active')
  .exists();
```

### 5.3 Quiz/Gaming Exam Restrictions

- **Authentication Required**: Quiz exams return 401 if not logged in
- **Premium Required**: Returns 403 with code `QUIZ_REQUIRES_PREMIUM`
- **Single Attempt**: Time-limited quizzes allow only one attempt per user

### 5.4 Password-Protected Exams

```json
// If exam has password
{
  "password_required": true,
  "code": "PASSWORD_REQUIRED"
}

// Request body must include:
{ "password": "exam_password" }
```

### 5.5 Daily Limit Enforcement

```javascript
// Backend checks daily attempts
const hasExceededLimit = (user) => {
  const limit = getExamAttemptLimit(user); // -1 for premium
  if (limit === -1) return false; // Unlimited
  
  const todayAttempts = ExamAttempt
    .whereDate('start_time', today())
    .where('student_id', user.id)
    .count();
    
  return todayAttempts >= limit;
}
```

---

## 6. SCHOLARSHIP APIs

### 6.1 Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scholarships` | Browse scholarships (default: active only) |
| GET | `/scholarships/{id}` | Scholarship details |

### 6.2 Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `include_inactive` | boolean | Include inactive scholarships |
| `per_page` | integer | Pagination size (default: 10) |

### 6.3 Scholarship Structure

```json
{
  "id": 1,
  "title": "Ethiopian Government Scholarship",
  "description": "Full scholarship for...",
  "deadline": "2026-06-01",
  "application_link": "https://...",
  "scholarship_type": { "id": 1, "name": "Government" },
  "country": "Ethiopia",
  "target_countries": "ET,KE,UG",
  "amount": 50000,
  "currency": "ETB",
  "education_level": "Undergraduate",
  "is_active": true,
  "requirements": "...",
  "benefits": "..."
}
```

### 6.4 Student Scholarship Preferences

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/student/scholarship-preferences` | Student | My preferences |
| GET | `/student/scholarship-preferences/summary` | Student | Preference summary |

---

## 7. BLOG/POST APIs

### 7.1 Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/posts` | List blog posts |
| GET | `/posts/{slug}` | Read specific post |
| GET | `/posts/featured` | Featured posts |
| GET | `/posts/{slug}/related` | Related posts |
| GET | `/posts/{postId}/comments` | Post comments |
| GET | `/posts/{postId}/media` | Post media |

### 7.2 AI Features (Public)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/posts/{id}/ai/summary` | Generate AI summary |
| POST | `/posts/{id}/ai/ask` | Ask questions about post |
| POST | `/posts/{id}/ai/questions` | Generate study questions |

### 7.3 Authenticated Interactions

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/posts/{postId}/like` | Toggle like |
| GET | `/posts/{postId}/like/check` | Check if liked |
| POST | `/posts/{postId}/comments` | Add comment |

---

## 8. COMPLETE API ENDPOINT MAP

### 8.1 Public Endpoints (No Auth)
```
GET    /api/health                          # Health check
GET    /api/general/info                    # System info
POST   /api/register                        # Register
POST   /api/login                           # Login
POST   /api/forgot-password                 # Forgot password
POST   /api/reset-password                  # Reset password
GET    /api/auth/google                     # Google OAuth
GET    /api/auth/google/callback            # Google callback

# Exams
GET    /api/exams/public                   # List public exams
GET    /api/exams/public/categories        # Categories
GET    /api/exams/public/category/{id}     # Exams by category
GET    /api/exams/public/{id}              # Exam details
GET    /api/exams/public/{id}/questions    # Exam questions
GET    /api/exams/daily-quizzes            # Daily quizzes
GET    /api/exams                          # All exams
GET    /api/exams/{id}                     # Exam by ID
GET    /api/exams/{id}/questions           # Questions with auth
GET    /api/exam-categories                # Categories
GET    /api/exam-categories/{id}           # Category details
GET    /api/exam-categories/{id}/exams     # Exams in category
GET    /api/exam-categories/statistics     # Stats
GET    /api/exam-categories/distribution   # Distribution

# Content
GET    /api/posts                          # Blog posts
GET    /api/posts/{slug}                   # Post by slug
GET    /api/posts/featured                 # Featured posts
GET    /api/posts/{slug}/related            # Related posts
GET    /api/posts/{postId}/comments        # Comments
GET    /api/posts/{postId}/media           # Media
POST   /api/posts/{id}/ai/summary          # AI summary
POST   /api/posts/{id}/ai/ask              # AI Q&A
POST   /api/posts/{id}/ai/questions        # Study questions
GET    /api/categories                     # Categories
GET    /api/tags                           # Tags
GET    /api/scholarships                   # Scholarships
GET    /api/scholarships/{id}              # Scholarship details
GET    /api/template-categories            # Template categories
GET    /api/templates                      # PPT templates
GET    /api/tutors/marketplace             # Tutor marketplace
```

### 8.2 Authenticated Endpoints (Any Role)
```
GET    /api/profile                        # User profile
PUT    /api/profile                        # Update profile
POST   /api/change-password                # Change password
POST   /api/logout                         # Logout
POST   /api/logout-all                     # Logout all devices
GET    /api/user                           # Current user

# Notifications
GET    /api/notifications                  # List notifications
GET    /api/notifications/unread-count      # Unread count
PUT    /api/notifications/{id}/mark-as-read # Mark read
PUT    /api/notifications/mark-all-as-read  # Mark all read
DELETE /api/notifications/{id}             # Delete notification

# Payments & Subscriptions
GET    /api/plans                          # Subscription plans
POST   /api/payments/initialize            # Initialize payment
POST   /api/payments/initiate              # Initiate payment
POST   /api/payments/upload-proof          # Upload proof
GET    /api/payments/my                    # My payments
GET    /api/subscriptions/my              # My subscription

# Blog Interactions
POST   /api/posts/{postId}/like            # Toggle like
GET    /api/posts/{postId}/like/check      # Check like
POST   /api/posts/{postId}/comments        # Add comment
PUT    /api/comments/{id}                  # Update comment
DELETE /api/comments/{id}                  # Delete comment

# Leaderboards
GET    /api/leaderboard                    # Global leaderboard
GET    /api/leaderboard/daily             # Daily
GET    /api/leaderboard/weekly            # Weekly
GET    /api/leaderboard/monthly            # Monthly
GET    /api/leaderboard/yearly            # Yearly
GET    /api/leaderboard/all-time          # All time
GET    /api/leaderboard/exam/{examId}      # Exam leaderboard
GET    /api/leaderboard/user/{userId}      # User positions

# Activities
POST   /api/activities/log                 # Log activity
GET    /api/activities/recent             # Recent activities
```

### 8.3 Student-Only Endpoints
```
GET    /api/student/dashboard              # Student dashboard
GET    /api/student/exam-attempts          # My attempts
GET    /api/student/answers                # My answers
POST   /api/student/answers/submit         # Submit answer
GET    /api/student/activities             # My activity logs
GET    /api/student/exam-preferences       # Exam preferences
GET    /api/student/scholarship-preferences # Scholarship preferences

# Exam Attempt (Protected)
POST   /api/exams/public/{id}/start         # Start attempt
POST   /api/exams/public/attempt/{id}/submit # Submit attempt
```

### 8.4 Premium-Only Quiz Endpoints
```
POST   /api/quiz/exams/{id}/start          # Start quiz (premium)
POST   /api/quiz/exams/{id}/submit         # Submit quiz (premium)
GET    /api/quiz/exams/{id}/time-remaining # Time remaining
GET    /api/quiz/history                   # Quiz history
GET    /api/quiz/leaderboard               # Quiz leaderboard
```

---

## 9. ERROR RESPONSES

### 9.1 Common Error Codes

| Code | HTTP | Meaning |
|------|------|---------|
| `QUIZ_REQUIRES_LOGIN` | 401 | Must login for quiz |
| `QUIZ_REQUIRES_PREMIUM` | 403 | Must upgrade for quiz |
| `GAMING_REQUIRES_LOGIN` | 401 | Must login for gaming |
| `GAMING_REQUIRES_PREMIUM` | 403 | Must upgrade for gaming |
| `PASSWORD_REQUIRED` | 403 | Exam needs password |
| - | 403 | Daily limit exceeded |
| - | 422 | Attempt already exists |
| - | 422 | Exam already completed |

### 9.2 Error Response Format

```json
{
  "success": false,
  "message": "Error description",
  "error": "Detailed error message",
  "code": "ERROR_CODE",
  "require_login": true,
  "require_premium": true
}
```

---

## 10. IMPLEMENTATION CHECKLIST FOR FRONTEND

### Exam Flow Implementation
- [ ] Fetch exam list from `/api/exams/public`
- [ ] Fetch questions from `/api/exams/public/{id}/questions`
- [ ] Handle question limits for non-premium users
- [ ] Start attempt with `/api/exams/public/{id}/start`
- [ ] Store attempt_id in session/localStorage
- [ ] Submit answers individually (study mode) or batch (test mode)
- [ ] Submit exam with `/api/exams/public/attempt/{id}/submit`
- [ ] Display results with score breakdown

### Authentication Implementation
- [ ] Store token in secure storage
- [ ] Add Bearer token to all authenticated requests
- [ ] Handle 401 errors with redirect to login
- [ ] Check premium status from user profile
- [ ] Implement token refresh (token expires in 2 hours)

### Premium Restrictions
- [ ] Check `isPremium` flag before showing quiz/gaming exams
- [ ] Handle `QUIZ_REQUIRES_PREMIUM` errors
- [ ] Show upgrade prompts for premium features
- [ ] Respect question limits in UI

### Session Protection
- [ ] Prevent multiple tabs for same exam
- [ ] Warn on page refresh during attempt
- [ ] Auto-save answers locally
- [ ] Handle time limits with countdown

---

*This document is based on the backend documentation at `ofijan-backend/docs/frontend.md` and route analysis from `ofijan-backend/routes/api.php`.*
