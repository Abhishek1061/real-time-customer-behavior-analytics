# Real-Time Customer Behavior Analytics Platform

## Overview

This project is a backend microservices platform for collecting customer activity events and producing analytics in near real time. It demonstrates an event-driven architecture with independent authentication, event publishing, and analytics services.

The system currently supports:

- User registration and login with JWT authentication.
- Publishing validated customer activity events through REST.
- Sending events to Apache Kafka on the `customer-activity-events` topic.
- Consuming events with a dedicated consumer group.
- Persisting unique events and querying analytics from a database.
- Using in-memory H2 databases for local development, with MySQL configuration available.

This repository is an evolving prototype rather than a production-ready analytics platform. The current implementation establishes the service boundaries and end-to-end event flow; additional reliability, security, testing, and platform capabilities are planned.

## Product Vision

The goal is to build a universal, website-integrated customer behavior analytics tool that works as a lightweight tracking platform for any web application. It should collect digital customer activity from third-party websites without requiring cameras or in-store devices.

A website owner will add a small JavaScript tracking script to a page. The script will generate anonymous visitor and session identities, capture selected user actions, and send events to the Activity API. Apache Kafka will provide asynchronous event transport, while the Analytics service will process, deduplicate, store, and aggregate events. A dashboard will present the insights through near-real-time visualizations.

The platform should help answer questions such as:

- Which pages and features receive the most attention?
- How do visitors move through a website or customer journey?
- Where do users stop or abandon a funnel?
- Which actions are associated with purchases, sign-ups, or subscriptions?
- Which products or content generate the most engagement?
- How do new and returning visitors behave differently?
- Which visitors or accounts show declining activity or churn risk?

The project is website analytics infrastructure, not an e-commerce application or a camera-based observation system. Example products, sign-up flows, dashboards, and checkout events can be tracked from any compatible website.

## Planned Tracking Model

The JavaScript tracker will collect behavioral events using a common event format:

```json
{
  "userId": null,
  "username": null,
  "anonymousVisitorId": "visitor-example-id",
  "sessionId": "session-example-id",
  "action": "CHECKOUT_STARTED",
  "page": "/checkout",
  "pageUrl": "https://example.com/checkout",
  "timestamp": "2026-11-30T21:47:19Z",
  "metadata": {
    "referrer": "https://example.com/cart",
    "pageTitle": "Checkout",
    "device": "mobile",
    "screenWidth": 390,
    "screenHeight": 844,
    "viewportWidth": 390,
    "viewportHeight": 844,
    "language": "en-US"
  }
}
```

The initial tracker should support:

- Automatic page-view events.
- Click tracking through declarative `data-track` attributes.
- Custom event tracking through a JavaScript API.
- Anonymous persistent visitor IDs and session IDs.
- Optional customer IDs after login.
- Page URL, title, referrer, device, viewport, language, and timestamp metadata.
- Batch or beacon delivery where available.
- Cross-origin collection from third-party websites.

Tracked events should be opt-in and configurable. Website owners should not collect sensitive form values, passwords, payment data, or personal content. A consent-management policy should be required before enabling non-essential tracking.

## Example Use Cases

### E-commerce

A retailer tracks page views, product views, searches, cart actions, checkout steps, and purchases.

Typical actions:

```text
PAGE_VIEW
PRODUCT_VIEW
SEARCH
ADD_TO_CART
REMOVE_FROM_CART
CHECKOUT_STARTED
CHECKOUT_COMPLETED
PURCHASE_COMPLETE
```

### SaaS and subscription products

A SaaS provider measures activation, feature adoption, and churn indicators.

Typical actions:

```text
USER_SIGNUP
ONBOARDING_STARTED
FEATURE_USED
UPGRADE_VIEWED
PAYMENT_FAILED
SUBSCRIPTION_CANCELLED
```

### Content and learning platforms

A publisher or learning platform tracks reading and course completion behavior.

Typical actions:

```text
ARTICLE_VIEWED
VIDEO_STARTED
LESSON_STARTED
LESSON_COMPLETED
QUIZ_ATTEMPTED
QUIZ_COMPLETED
CERTIFICATE_GENERATED
```

### Lead-generation websites

A business website measures which pages and calls to action generate qualified leads.

Typical actions:

```text
PAGE_VIEW
FORM_OPENED
FORM_FIELD_COMPLETED
FORM_SUBMITTED
DEMO_REQUESTED
CONTACT_REQUESTED
```

## Target Architecture

```text
Any Website
    |
    | tracking.js loaded by the website
    | visitor/session identity and page metadata
    v
ActivityCollection API
  |
  | validate event
  | assign event ID
  | set Kafka partition key
  v
customer-activity-events Kafka topic
  |
  | consumer group
  v
Analytics Service
  |
  +-- deduplicate events
  +-- store raw events
  +-- maintain session and customer aggregates
  +-- expose REST and streaming insights
  v
Persistent analytics database
  |
  v
Dashboard and reporting APIs
```

The existing services provide the foundation:

- `UserService` will manage website owners and, when enabled, authenticated customer identities.
- `ActivityService` will expose the public event collection API and publish events to Kafka.
- `Kafka` will decouple collection from analytics processing.
- `AnalyticsService` will consume and store events and produce summaries.
- The analytics database will retain event and aggregate data.
- The future dashboard will show live activity and historical trends.

## Architecture

```text
Client
  |
  | HTTP
  v
+------------------+       +------------------+
|   UserService    |       |  ActivityService |
|  Port 8080       |       |  Port 8081       |
|  Register/Login  |       |  Publish activity|
|  JWT protected   |       |  Validate event  |
+--------+---------+       +--------+---------+
         |                          |
         | JPA / H2 or MySQL        | Kafka producer
         v                          v
  userdb                  customer-activity-events
                                |
                                | Kafka consumer
                                v
                         +------+---------+
                         | AnalyticsService|
                         | Port 8082       |
                         | Consume/events  |
                         | Summaries       |
                         +------+---------+
                                |
                                | JPA / H2 or MySQL
                                v
                            analyticsdb
```

Docker Compose provides Zookeeper, Kafka, and MySQL. The three Spring Boot applications are run separately unless container support is added later.

## Services

| Service | Responsibility | Port | Storage |
| --- | --- | --- | --- |
| `UserService` | User registration, login, JWT validation, and current-user lookup | `8080` | H2 `userdb` by default; MySQL supported |
| `ActivityService` | REST event acceptance and Kafka publication | `8081` | None |
| `AnalyticsService` | Kafka consumption, deduplicated persistence, and analytics queries | `8082` | H2 `analyticsdb` by default; MySQL supported |

## Technology Stack

- Java 17
- Spring Boot 3.5.0
- Spring Web and Spring Validation
- Spring Security and JJWT 0.11.5
- Spring Kafka
- Spring Data JPA / Hibernate
- Apache Kafka and Zookeeper
- H2 for local development
- MySQL 8 for persistent local databases
- Maven
- Docker Compose

## Project Structure

```text
.
├── docker-compose.yml             # Kafka, Zookeeper, and MySQL
├── docker/mysql-init/01-init.sql  # Creates userdb and analyticsdb
├── UserService/
│   └── src/main/java/com/realtimeEcho/UserService
├── ActivityService/
│   └── src/main/java/com/realtimeEcho/ActivityService
└── AnalyticsService/
    └── src/main/java/com/realtimeEcho/AnalyticsService
```

## Running the Project

### Prerequisites

- Java 17
- Maven 3.8+ or the Maven Wrapper available in `UserService`
- Docker and Docker Compose

### 1. Start infrastructure

Run from this repository directory:

```bash
docker compose up -d
```

This starts:

- Zookeeper on `2181`
- Kafka on `9092`
- Kafka internal listener on `29092`
- MySQL on `3306`

Check the containers:

```bash
docker compose ps
```

### 2. Start the services

Open three terminals from this repository directory:

```bash
mvn -f UserService/pom.xml spring-boot:run
```

```bash
mvn -f ActivityService/pom.xml spring-boot:run
```

```bash
mvn -f AnalyticsService/pom.xml spring-boot:run
```

The service ports are:

- User: `http://localhost:8080`
- Activity: `http://localhost:8081`
- Analytics: `http://localhost:8082`

## API Reference

### User Service

#### Register

```http
POST /auth/register
Content-Type: application/json

{
  "username": "aishwarya",
  "email": "aish@gmail.com",
  "password": "1234"
}
```

#### Login

```http
POST /auth/login
Content-Type: application/json

{
  "username": "aishwarya",
  "password": "1234"
}
```

The login response contains a JWT `token`.

#### Get the authenticated user

```http
GET /users/me
Authorization: Bearer <token>
```

#### Health

```http
GET /users/health
```

### Activity Service

#### Publish activity

```http
POST /activities
Content-Type: application/json

{
  "userId": 1,
  "username": "aishwarya",
  "action": "PAGE_VIEW",
  "page": "/products",
  "metadata": {
    "device": "mobile",
    "sessionId": "S-101"
  }
}
```

The service generates an event ID and publishes the event with the username as the Kafka key.

#### Health

```http
GET /activities/health
```

### Analytics Service

```http
GET /analytics
GET /analytics/user/aishwarya
GET /analytics/summary/actions
GET /analytics/health
```

Events are sorted by event time for the list and username queries. The action summary groups stored events by action. Duplicate event IDs are ignored so Kafka redelivery does not create duplicate rows.

## Database Configuration

### Default: H2

`UserService` and `AnalyticsService` use in-memory H2 databases by default. Data is lost when a service restarts.

H2 consoles:

- `http://localhost:8080/h2-console`
- `http://localhost:8082/h2-console`

### Optional: MySQL

The Compose file initializes both `userdb` and `analyticsdb`. To enable MySQL in a service, replace its H2 properties with:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/userdb
spring.datasource.username=root
spring.datasource.password=root
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver
spring.jpa.hibernate.ddl-auto=update
spring.jpa.database-platform=org.hibernate.dialect.MySQLDialect
```

Use `analyticsdb` for `AnalyticsService`.

## Testing

Each module currently includes a Spring context-load test:

```bash
mvn -f UserService/pom.xml test
mvn -f ActivityService/pom.xml test
mvn -f AnalyticsService/pom.xml test
```

The tests confirm that the Spring application context starts, but the project currently lacks broad unit, integration, API, security, Kafka, and database test coverage.

## Current Implementation Status

Completed:

- Three independently runnable Spring Boot microservices.
- User registration and login.
- BCrypt password storage.
- Stateless JWT authentication.
- Protected `/users/me` endpoint.
- Kafka producer and consumer configuration.
- Customer activity event DTO and validation.
- Event ID generation and Kafka username keys.
- JPA analytics persistence.
- Event deduplication by event ID.
- Analytics list, user lookup, action aggregation, and health endpoints.
- H2 default databases and optional MySQL support.
- Docker Compose infrastructure for Zookeeper, Kafka, and MySQL.

Known limitations:

- Service-to-service authorization is not yet implemented.
- The activity endpoint is not protected by the JWT issued by `UserService`.
- Kafka and database errors do not have a complete retry, dead-letter, or alerting strategy.
- H2 is volatile and is not suitable as a production data store.
- Secrets are stored in source configuration and should be externalized.
- The Docker Compose setup provisions infrastructure only, not application containers.
- API documentation, a frontend, dashboards, metrics, and tracing are not present yet.
- Test coverage is limited to application context tests.
- No CI/CD pipeline or deployment manifests are included.

## Future Plans and Roadmap

### Phase 0: Universal Website Tracking MVP

- Publish a framework-neutral JavaScript tracking script.
- Create a simple script tag installation flow for any website.
- Generate anonymous visitor and session identifiers in browser storage.
- Capture page-view, click, session, referrer, and device metadata.
- Support custom event tracking through `RealtimeEcho.track(...)`.
- Add cross-origin support and an API key or project ID model.
- Add a demo website and a live analytics dashboard.
- Show live events, action counts, and active visitors.

The MVP does not require a frontend framework on the target website. A website should be able to integrate through the JavaScript tracking script, REST API, or both.

### Phase 1: Hardening the MVP

- Add comprehensive unit and integration tests for each service.
- Protect activity and analytics APIs consistently with JWT authentication.
- Implement role-based authorization and fine-grained permissions.
- Externalize secrets and environment-specific configuration.
- Improve validation and standardized error responses.
- Introduce Kafka retry, recovery, dead-letter topic, and duplicate handling behavior.
- Add real database migrations instead of relying only on JPA schema updates.

### Phase 2: Platform and Developer Experience

- Add Dockerfiles for all three services.
- Extend Docker Compose or introduce Kubernetes manifests for local and deployed runs.
- Add OpenAPI/Swagger documentation and API examples.
- Configure centralized logging and structured log formats.
- Add health, readiness, metrics, distributed tracing, and alerting.
- Create CI/CD pipelines for build, test, security scanning, and deployment.

### Phase 3: Analytics and Scalability

- Add time-window analytics such as hourly and daily activity.
- Add customer journey, session, conversion, funnel, retention, and churn features.
- Introduce streaming aggregations and a dedicated analytics store.
- Support pagination and filtering for event queries.
- Add real-time WebSocket or Server-Sent Events delivery.
- Partition Kafka events and scale consumers appropriately.
- Implement caching for frequently accessed summaries.

### Phase 4: Product and Data Governance

- Build a web dashboard for monitoring activity and trends.
- Add customer-level insight and user segmentation views.
- Introduce data retention, anonymization, and privacy controls.
- Add audit logs and configurable event policies.
- Add observability-driven capacity planning and performance targets.

## Stopping the Infrastructure

```bash
docker compose down
```

To remove the MySQL volume, use Docker Compose volume cleanup explicitly and only when persistent data is no longer needed.
