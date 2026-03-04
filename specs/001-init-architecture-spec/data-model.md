# Data Model: Initial Architecture Setup

## Entity: Workspace

- Description: Monorepo container coordinating all applications and shared packages.
- Fields:
  - `name` (string, required)
  - `apps` (array<AppRef>, required, min length 4)
  - `packages` (array<PackageRef>, required, min length 2)
  - `tooling` (object, required)
- Validation Rules:
  - App names must be unique.
  - Package names must be unique.
  - Workspace must include at least one gateway and one frontend app.
- Relationships:
  - One-to-many with `ServiceComponent`.

## Entity: ServiceComponent

- Description: Deployable runtime component (gateway, microservice, or web app).
- Fields:
  - `componentId` (string, required, unique)
  - `componentType` (enum: `gateway` | `microservice` | `frontend`, required)
  - `ownerDomain` (string, required)
  - `runtimeStatus` (enum: `provisioned` | `running` | `degraded` | `stopped`, required)
- Validation Rules:
  - `gateway` components must not declare direct database access.
  - `microservice` components must declare layered boundaries.
- Relationships:
  - One-to-many with `UseCase`.
  - One-to-many with `MessageContract`.

## Entity: RequestContext

- Description: Metadata propagated across boundary hops for identity and tracing.
- Fields:
  - `correlationId` (string, required)
  - `userId` (string, required for authenticated requests)
  - `requestTimestamp` (datetime, required)
- Validation Rules:
  - `correlationId` must be non-empty and immutable for full request lifecycle.
  - `userId` must never carry raw JWT.
- Relationships:
  - Attached to one `GatewayRequest` and propagated to many `MessageContract` records.

## Entity: GatewayRequest

- Description: Client-facing API request handled synchronously at gateway.
- Fields:
  - `requestId` (string, required, unique)
  - `operationName` (string, required)
  - `authState` (enum: `authenticated` | `unauthorized`, required)
  - `responseState` (enum: `success` | `client_error` | `service_unavailable` | `server_error`, required)
- Validation Rules:
  - Unauthorized requests must terminate at gateway with 401.
  - Broker-unavailable requests must terminate fast with 503-equivalent error.
- State Transitions:
  - `authenticated -> success`
  - `authenticated -> service_unavailable`
  - `authenticated -> server_error`
  - `unauthorized -> client_error`

## Entity: MessageContract

- Description: Asynchronous request/response envelope exchanged with internal services.
- Fields:
  - `messageName` (string, required)
  - `headers` (object, required: `correlationId`, `userId`)
  - `payload` (object, required, lightweight)
  - `resultType` (enum: `success` | `error`, required)
- Validation Rules:
  - Headers must include `correlationId` and `userId` for authenticated flow.
  - Payload must not contain files or large binary blobs.
  - Error result must follow standardized shape.
- Relationships:
  - Originates from one `GatewayRequest`.
  - Processed by one `ServiceComponent`.

## Entity: StandardizedError

- Description: Domain-safe error response contract shared across service boundaries.
- Fields:
  - `code` (string, required)
  - `message` (string, required)
  - `correlationId` (string, required)
- Validation Rules:
  - `message` must be client-safe (no stack trace or infrastructure internals).
  - `code` must be stable for programmatic handling.
- Relationships:
  - Referenced by `MessageContract` and translated by `GatewayRequest` response mapping.

## Entity: UseCase

- Description: Application-layer business operation in a service.
- Fields:
  - `useCaseName` (string, required)
  - `testStatus` (enum: `missing` | `passing`, required)
  - `dependencies` (array<string>, required)
- Validation Rules:
  - Every use case must have at least one corresponding unit test.
  - Dependencies must be interfaces, not concrete infrastructure types.
- Relationships:
  - Belongs to one `ServiceComponent`.

## Entity: UIComponent

- Description: Reusable frontend component owned by the shared UI package.
- Fields:
  - `componentName` (string, required, unique in package)
  - `category` (string, required)
  - `reusabilityScope` (enum: `cross-app` | `single-app`, required)
  - `implementationStatus` (enum: `draft` | `ready`, required)
- Validation Rules:
  - Cross-app components must reside in the shared UI package.
  - Components intended for reuse must have at least one Storybook story.
- Relationships:
  - One-to-many with `StorybookStory`.

## Entity: StorybookStory

- Description: Documented visual and behavioral variant of a shared UI component.
- Fields:
  - `storyId` (string, required, unique)
  - `componentName` (string, required)
  - `stateName` (string, required, e.g., default/disabled/loading)
  - `isPublished` (boolean, required)
- Validation Rules:
  - Every reusable shared component must have at least one published story.
  - Story states must avoid exposing sensitive runtime data.
- Relationships:
  - Belongs to one `UIComponent`.
