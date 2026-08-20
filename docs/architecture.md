# Architecture

## Runtime topology

```mermaid
flowchart TB
  Browser --> CloudFront
  CloudFront --> S3
  Browser --> Cognito
  Browser --> ApiGateway
  Cognito --> ApiGateway
  ApiGateway --> Lambda
  Lambda --> DynamoDB
  Lambda --> Bedrock
  Lambda --> CloudWatch
```

## Ownership boundary

The Cognito authorizer validates the token before the request reaches Lambda. Lambda extracts `requestContext.authorizer.claims.sub` and builds the DynamoDB partition key as `USER#<sub>`. No browser-supplied owner identifier is accepted for authorization.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/tasks` | List/search/filter authenticated user's tasks |
| POST | `/tasks` | Create task |
| PUT | `/tasks` | Update task |
| DELETE | `/tasks` | Delete task |
| POST | `/ai` | Explicit AI suggestion workflow |

## AI trust boundary

AI receives only the task/context selected by the user. The response is returned as a suggestion. AI does not receive direct DynamoDB mutation authority and cannot mark a task complete, delete a task or change a deadline by itself.

## Infrastructure source of truth

`cloudformation/template.yaml` is an AWS SAM template that transforms to CloudFormation resources. `scripts/deploy.*` runs the SAM build/deploy workflow, then publishes frontend assets to the CloudFront-backed private bucket.
