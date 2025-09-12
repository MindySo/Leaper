# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Leaper** is an influencer marketing platform that connects influencers and advertisers, providing data-driven performance analysis and insights across multiple platforms (YouTube, Instagram, Naver Blog).

## Architecture

This is a multi-service architecture with:
- **Backend**: Spring Boot application (Java 17) in `backend-spring/leaper/`
- **Frontend**: (structure to be determined)

### Backend Domain Structure

```
src/main/java/com/ssafy/leaper/
├── domain/
│   ├── advertiser/          # 광고주 (Advertiser) domain
│   ├── auth/               # Authentication/Authorization
│   ├── chat/               # Chat functionality
│   ├── content/            # Content management
│   ├── influencer/         # 인플루언서 (Influencer) domain
│   ├── insight/            # Analytics and insights
│   ├── platformAccount/    # Platform account connections
│   └── type/               # Common types
└── global/
    ├── common/             # Common responses/entities
    ├── config/             # Configuration
    ├── error/              # Error handling
    └── jwt/                # JWT authentication
```

## Development Commands

### Backend (Spring Boot)

Navigate to `backend-spring/leaper/` directory first:

**Build and Run:**
```bash
cd backend-spring/leaper
./gradlew build
./gradlew bootRun
```

**Testing:**
```bash
./gradlew test
./gradlew test --tests "*ClassName*"  # Run specific test class
```

**Clean Build:**
```bash
./gradlew clean build
```

## Development Patterns

### API Response Structure
All APIs use the standardized `ApiResponse<T>` wrapper:

**Success Response:**
```json
{
  "status": "SUCCESS",
  "data": { }
}
```

**Error Response:**
```json
{
  "status": "ERROR", 
  "data": {
    "errorCode": "USER-001"
  }
}
```

### Controller Pattern
Controllers extend `BaseController` and use the `handle()` method:

```java
@RestController
@RequestMapping("/api/v1/example")
public class ExampleController extends BaseController {
    
    @GetMapping
    public ResponseEntity<ApiResponse<ExampleResponse>> getExample() {
        return handle(exampleService.getExample());
    }
}
```

### Service Layer Pattern
Services return `ServiceResult<T>` for consistent error handling:

```java
@Service
@Transactional(readOnly = true)
public class ExampleServiceImpl implements ExampleService {
    
    @Override
    public ServiceResult<ExampleResponse> getExample(Long id) {
        Example entity = repository.findById(id).orElse(null);
        if (entity == null) {
            return ServiceResult.fail(ErrorCode.EXAMPLE_NOT_FOUND);
        }
        return ServiceResult.ok(ExampleResponse.from(entity));
    }
}
```

### Entity Conventions
- Use `@EntityListeners(AuditingEntityListener.class)` for audit fields
- Include `@CreatedDate` and `@LastModifiedDate`
- Use static factory methods: `from()` for single parameter, `of()` for multiple parameters
- Use `@Builder` pattern with private constructors

### DTO Conventions
- Separate Request/Response DTOs in `dto/request/` and `dto/response/` directories
- Don't suffix with "Dto"
- Use validation annotations (`@NotNull`, `@NotEmpty`, `@NotBlank`)
- Provide static factory methods: `from()` for entity conversion

### Error Handling
- Define domain-specific error codes in `ErrorCode` enum
- Use format: `DOMAIN_DESCRIPTION` (e.g., `USER_NOT_FOUND`, `AUTH_INVALID_TOKEN`)
- Services should not throw exceptions directly; use `ServiceResult.fail()`

### Key Technologies
- **Framework**: Spring Boot 3.5.5, Java 17
- **Database**: MySQL with JPA/Hibernate
- **Security**: JWT-based authentication
- **Documentation**: Swagger/OpenAPI
- **Build Tool**: Gradle
- **Additional**: WebSocket support, scheduled tasks

### Database Entities Overview
Core entities include:
- **Influencer**: Platform creators with profile and account information
- **Advertiser**: Companies seeking influencer partnerships  
- **Platform Account**: Connected social media accounts (YouTube, Instagram, Blog)
- **Content**: Platform-specific posts/videos with metadata
- **Insight Data**: Performance analytics and AI-powered analysis
- **Trend/Ranking**: Daily trending and popular content/influencer data