# Ofijan Backend API: Complete Documentation

*Document Version: 1.1 - Last Updated April 17, 2026*

## Global Configuration

- **Base URL**: `http://localhost:8000/api`
- **Content-Type**: `application/json`
- **Accept**: `application/json`
- **Authentication**: Bearer Token (Laravel Sanctum)

## Authentication Flow

### 1. Register New User
```bash
POST /api/register
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123!",
  "phone": "0912345678",
  "telegramUsername": "@johndoe",
  "preferredCategories": ["Grade 6", "Grade 8"]
}
```

**Response:**
```json
{
  "message": "Registration successful",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student"
  },
  "token": "1|abc123def456..."
}
```

### 2. Login
```bash
POST /api/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student",
    "is_premium": false
  },
  "token": "1|abc123def456..."
}
```

### 3. Google OAuth
```bash
GET /api/auth/google
# Redirects to Google OAuth consent screen

GET /api/auth/google/callback?code=AUTH_CODE
# Handles Google OAuth callback
```

---

## 1. Public Endpoints (No Authentication)

Endpoints accessible by anyone, including unauthenticated visitors.

| Method | Endpoint | Controller Method | Description |
| :--- | :--- | :--- | :--- |
| GET | /health | Closure | API health and database status check |
| GET | /general/info | UserController@generalInfo | Static system information |
| POST | /register | AuthController@register | Student registration |
| POST | /login | AuthController@login | Login and obtain token |
| POST | /forgot-password | AuthController@forgotPassword | Reset password email request |
| POST | /reset-password | AuthController@resetPassword | Perform password reset |
| GET | /auth/google | GoogleAuthController@redirectToGoogle | Google OAuth redirect |
| GET | /auth/google/callback | GoogleAuthController@handleGoogleCallback | Google OAuth callback handler |
| GET | /exams/public | PublicExamController@index | List all public exams |
| GET | /exams/public/categories | PublicExamController@getCategories | List categories for public exams |
| GET | /exams/public/category/{id} | PublicExamController@getByCategory | Exams filtered by category |
| GET | /exams/public/{id} | PublicExamController@show | View specific public exam details |
| GET | /exams/daily-quizzes | ExamController@getDailyQuizzes | Fetch currently active daily quizzes |
| GET | /exams | ExamController@index | List all exams (public view) |
| GET | /exams/{id} | ExamController@show | View specific exam (public view) |
| GET | /exam-categories | ExamCategoryController@index | List all exam categories |
| GET | /exam-categories/{id} | ExamCategoryController@show | View specific category |
| GET | /exam-categories/{id}/exams | ExamCategoryController@getExams | Exams belonging to a category |
| GET | /exam-categories/statistics | ExamCategoryController@getWithStatistics | Categories with aggregated counts |
| GET | /exam-categories/distribution | ExamCategoryController@getCategoryDistribution | Question distribution among categories |
| GET | /template-categories | TemplateCategoryController@index | List PPT template categories |
| GET | /templates | TemplateController@index | Browse premium PPT templates |
| GET | /tutors/marketplace | TutorController@getMarketplace | Browse available tutors |
| GET | /posts | PostController@index | List blog posts |
| GET | /posts/{slug} | PostController@show | Read specific blog post |
| POST | /posts/{id}/ai/summary | PostController@generateSummary | AI-generated summary of post |
| POST | /posts/{id}/ai/ask | PostController@askAI | Ask specific questions about a post |
| GET | /categories | CategoryController@index | General content categories |
| GET | /tags | TagController@index | List all tags |
| GET | /scholarships | ScholarshipController@index | Browse available scholarships |

### Example Public API Calls

**Get All Public Exams:**
```bash
GET /api/exams/public
Authorization: Bearer {token} # Optional
```

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Grade 6 Mathematics Final",
      "category": "Grade 6",
      "topic": "Mathematics",
      "totalQuestions": 50,
      "duration": 60,
      "hasGamingMode": true,
      "isPremium": false
    }
  ]
}
```

**Get Categories with Statistics:**
```bash
GET /api/exam-categories/statistics
```

**Response:**
```json
{
  "data": [
    {
      "id": 1,
      "name": "Grade 6",
      "exam_count": 25,
      "total_questions": 1250,
      "avg_duration": 45
    }
  ]
}
```

---

## 2. Authenticated General Endpoints

Accessible by any logged-in user regardless of role.

| Method | Endpoint | Controller Method | Description |
| :--- | :--- | :--- | :--- |
| GET | /profile | AuthController@profile | Get logged-in user profile |
| PUT | /profile | AuthController@updateProfile | Update name, bio, or telegram |
| POST | /change-password | AuthController@changePassword | Change user password |
| POST | /logout | AuthController@logout | Revoke current token |
| GET | /notifications | NotificationController@index | List user notifications |
| PUT | /notifications/mark-all-as-read | NotificationController@markAllAsRead | Clear unread notifications |
| POST | /payments/initialize | PaymentController@initialize | Start a new subscription payment |
| GET | /plans | PlanController@index | View available subscription plans |
| POST | /ai/fix-grammar | PostController@fixGrammar | AI assistant for content writing |
| GET | /sync/status | DeltaSyncController@getSyncStatus | Mobile sync state check |

### Example Authenticated API Calls

**Get User Profile:**
```bash
GET /api/profile
Authorization: Bearer {token}
```

**Response:**
```json
{
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student",
    "is_premium": false,
    "avatar": "https://example.com/avatar.jpg",
    "telegram_username": "@johndoe",
    "created_at": "2026-04-17T04:58:00.000000Z"
  }
}
```

**Update Profile:**
```bash
PUT /api/profile
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "John Smith",
  "telegram_username": "@johnsmith"
}
```

---

## 3. Student Specialized Endpoints

Specifically for users with the `student` role.

| Method | Endpoint | Controller Method | Description |
| :--- | :--- | :--- | :--- |
| GET | /student/dashboard | UserController@studentDashboard | Personalized stats and overview |
| GET | /student/exam-attempts | ExamAttemptController@getMyAttempts | History of taken exams |
| GET | /student/answers | StudentAnswerController@getMyAnswers | Detailed history of answers given |
| POST | /student/answers/submit | StudentAnswerController@submitAnswer | Submit an answer for a question |
| GET | /student/activities | StudentActivityLogController@getMyLogs | Own activity trail |
| GET | /student/exam-preferences | StudentExamPreference@getMyPreferences | Personalized study settings |
| POST | /tutors/profile | TutorController@createProfile | Create student tutor profile |
| GET | /messages | TutorController@getMyMessages | Chat interaction list |

### Example Student API Calls

**Get Student Dashboard:**
```bash
GET /api/student/dashboard
Authorization: Bearer {token}
```

**Response:**
```json
{
  "data": {
    "total_exams_taken": 15,
    "average_score": 85.5,
    "total_study_time": 1200,
    "recent_attempts": [
      {
        "id": 1,
        "exam_name": "Grade 6 Math Final",
        "score": 92,
        "completed_at": "2026-04-17T04:58:00.000000Z"
      }
    ],
    "category_performance": {
      "Mathematics": 88,
      "Science": 82,
      "English": 91
    }
  }
}
```

**Submit Exam Answer:**
```bash
POST /api/student/answers/submit
Authorization: Bearer {token}
Content-Type: application/json

{
  "exam_attempt_id": 1,
  "question_id": 1,
  "answer": "A",
  "time_taken": 30
}
```

---

## 4. Teacher Specialized Endpoints

Specifically for users with the `teacher` role.

| Method | Endpoint | Controller Method | Description |
| :--- | :--- | :--- | :--- |
| GET | /teacher/dashboard | TeacherResultsController@dashboard | Overview of assigned students/exams |
| GET | /teacher/exams | TeacherExamController@index | List teacher-created/assigned exams |
| POST | /teacher/exams/{id}/questions | TeacherExamController@addQuestions | Add questions to a teacher exam |
| POST | /teacher/exams/{id}/assign-students | TeacherExamAssignment@assign | Set students for an exam |
| GET | /teacher/students | TeacherStudentController@index | List students managed by teacher |
| GET | /teacher/statistics/difficulty | QuestionStatistics@getDifficulty | Stats on question toughness |
| GET | /teacher/exams/{id}/results | TeacherResults@getExamResults | Full grade report for an exam |

### Example Teacher API Calls

**Get Teacher Dashboard:**
```bash
GET /api/teacher/dashboard
Authorization: Bearer {token}
```

**Assign Students to Exam:**
```bash
POST /api/teacher/exams/1/assign-students
Authorization: Bearer {token}
Content-Type: application/json

{
  "student_ids": [1, 2, 3, 4, 5]
}
```

---

## 5. Content Management (Admin / Encoder / Teacher)

End-points for managing the library of questions and exams.

| Method | Endpoint | Module | Description |
| :--- | :--- | :--- | :--- |
| GET | /content/questions | Questions | View all questions (paginated) |
| POST | /questions | Questions | Create a new question |
| PUT | /questions/{id}/approve | Admin | Approve a question for exams |
| GET | /content/exams | Exams | View all exams |
| POST | /exams | Exams | Create a new exam |
| POST | /exams/{id}/activate | Exams | Go live with an exam |
| GET | /content/exam-categories | Categories | Manage exam categories |
| GET | /questions/top-five | Analytics | Most popular questions |
| GET | /questions/topic/{id} | Questions | Bulk fetch by topic |

### Example Content Management API Calls

**Create New Question:**
```bash
POST /api/questions
Authorization: Bearer {token}
Content-Type: application/json

{
  "exam_id": 1,
  "type": "multiple_choice",
  "question": "What is 2 + 2?",
  "options": ["3", "4", "5", "6"],
  "correct_answer": "1",
  "explanation": "2 + 2 equals 4",
  "points": 5
}
```

**Create New Exam:**
```bash
POST /api/exams
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Grade 6 Mathematics Test",
  "category": "Grade 6",
  "topic": "Mathematics",
  "duration": 60,
  "has_gaming_mode": true,
  "is_premium": false
}
```

---

## 6. Admin Exclusive Endpoints

High-level system administration and analytics.

| Method | Endpoint | Module | Description |
| :--- | :--- | :--- | :--- |
| GET | /admin/dashboard | Analytics | Master system dashboard |
| GET | /admin/analytics/revenue | Finance | Monthly income reports |
| GET | /admin/detailed-analytics | Analytics | Granular user behavior trends |
| GET | /admin/premium-users | Users | List of paying subscribers |
| API | /users | Management | Full User CRUD (GET, POST, PUT, DELETE) |
| API | /milestones | Staff | Management of performance targets |
| GET | /testimonials/pending | Social | Moderate student feedback |
| POST | /leaderboards/generate | Social | Recalculate global rankings |
| GET | /admin/settings | System | Global platform configuration |
| POST | /admin/payments/{id}/approve | Finance | Manually verify proof-of-payment |

### Example Admin API Calls

**Get Admin Dashboard:**
```bash
GET /api/admin/dashboard
Authorization: Bearer {token}
```

**Response:**
```json
{
  "data": {
    "total_users": 1500,
    "active_subscriptions": 250,
    "monthly_revenue": 5000,
    "total_exams": 500,
    "completion_rate": 78.5
  }
}
```

---

## 7. Data Structures

### User Object
```json
{
  "id": 1,
  "name": "John Doe",
  "email": "john@example.com",
  "role": "student|teacher|encoder|admin",
  "is_premium": false,
  "avatar": "https://example.com/avatar.jpg",
  "telegram_username": "@johndoe"
}
```

### Exam Object
```json
{
  "id": 1,
  "name": "Grade 6 Mathematics Final",
  "category": "Grade 6",
  "topic": "Mathematics",
  "totalQuestions": 50,
  "duration": 60,
  "hasGamingMode": true,
  "isPremium": false
}
```

### Question Types

#### Multiple Choice
```json
{
  "type": "multiple_choice",
  "question": "What is 2 + 2?",
  "options": ["3", "4", "5", "6"],
  "correct_answer": "1"
}
```

#### True/False
```json
{
  "type": "true_false",
  "question": "The Earth is round",
  "correct_answer": "true"
}
```

#### Essay
```json
{
  "type": "essay",
  "question": "Explain the importance of mathematics",
  "max_words": 500
}
```

#### Matching
```json
{
  "type": "matching",
  "question": "Match the following",
  "matching_pairs": [
    {"left": "2 + 2", "right": "4"},
    {"left": "3 + 3", "right": "6"}
  ]
}
```

### Roles
- **student**: Standard user, can attempt exams
- **teacher**: Can manage groups of students and specific exams
- **encoder**: Content creation specialist
- **admin**: Full system control

---

## 8. Error Handling

### Standard Error Response Format
```json
{
  "error": "Error message",
  "message": "Detailed error description",
  "code": "ERROR_CODE"
}
```

### Common HTTP Status Codes
- **200**: Success
- **201**: Created
- **400**: Bad Request
- **401**: Unauthorized
- **403**: Forbidden
- **404**: Not Found
- **422**: Validation Error
- **500**: Internal Server Error

### Example Error Responses
```json
{
  "error": "Validation failed",
  "message": "The email field is required",
  "errors": {
    "email": ["The email field is required"]
  }
}
```

---

## 9. Rate Limiting

- **Login**: 5 attempts per minute
- **Register**: 3 attempts per minute
- **Password Reset**: 3 attempts per hour
- **General API**: 100 requests per minute per user

---

## 10. SDK/Client Integration

### JavaScript Example
```javascript
// API Client Setup
const API_BASE_URL = 'http://localhost:8000/api';

class OfijanAPI {
  constructor(token = null) {
    this.token = token;
  }

  setToken(token) {
    this.token = token;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` })
      },
      ...options
    };

    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  // Authentication
  async login(email, password) {
    const data = await this.request('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.setToken(data.token);
    return data;
  }

  async register(userData) {
    return this.request('/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  // Exams
  async getPublicExams() {
    return this.request('/exams/public');
  }

  async getExamCategories() {
    return this.request('/exam-categories');
  }

  // Student endpoints
  async getStudentDashboard() {
    return this.request('/student/dashboard');
  }

  async submitAnswer(answerData) {
    return this.request('/student/answers/submit', {
      method: 'POST',
      body: JSON.stringify(answerData)
    });
  }
}

// Usage Example
const api = new OfijanAPI();

// Login
try {
  const result = await api.login('user@example.com', 'password');
  console.log('Logged in:', result.user);
} catch (error) {
  console.error('Login failed:', error.message);
}
```

---

## 11. Testing

### Health Check
```bash
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-04-17T04:58:00.000000Z",
  "database": {
    "connected": true,
    "connection": "mysql"
  },
  "services": {
    "api": "running",
    "database": "connected"
  }
}
```

### Debug Tables (Development Only)
```bash
GET /api/debug/tables
```

**Response:**
```json
{
  "status": "ok",
  "table_counts": {
    "users": 1500,
    "exam_categories": 8,
    "exams": 500,
    "questions": 5000,
    "student_activity_logs": 10000,
    "exam_attempts": 25000
  }
}
```

---

## 12. WebSocket Support (Future Feature)

### Real-time Notifications
```javascript
// WebSocket connection for real-time updates
const ws = new WebSocket('ws://localhost:8000/ws/notifications?token={token}');

ws.onmessage = (event) => {
  const notification = JSON.parse(event.data);
  console.log('New notification:', notification);
};
```

---

*This documentation covers all available endpoints as of version 1.1. For the most up-to-date information, check the API health endpoint or contact the development team.*
