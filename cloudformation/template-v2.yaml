AWSTemplateFormatVersion: '2010-09-09'
Description: >
  TaskForge AI - Enterprise Serverless Smart Task Management Platform Infrastructure.
  Contains DynamoDB, IAM Execution Role, and Lambda Function.

Resources:

  # =========================================================================
  # DATABASE LAYER
  # =========================================================================
  TaskForgeTasksTable:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: TaskForgeTasks
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - AttributeName: userId
          AttributeType: S
        - AttributeName: taskId
          AttributeType: S
      KeySchema:
        - AttributeName: userId
          KeyType: HASH
        - AttributeName: taskId
          KeyType: RANGE
      Tags:
        - Key: Project
          Value: TaskForgeAI
        - Key: Environment
          Value: Production

  # =========================================================================
  # SECURITY & IAM LAYER
  # =========================================================================
  LambdaExecutionRole:
    Type: AWS::IAM::Role
    Properties:
      RoleName: TaskForgeAI-LambdaExecutionRole
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal:
              Service:
                - lambda.amazonaws.com
            Action:
              - sts:AssumeRole
      Policies:
        - PolicyName: TaskForgeAI-LambdaPolicy
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              # Permitting CloudWatch Logging
              - Effect: Allow
                Action:
                  - logs:CreateLogGroup
                  - logs:CreateLogStream
                  - logs:PutLogEvents
                Resource: arn:aws:logs:*:*:*

              # Permitting Least Privilege DynamoDB Access
              - Effect: Allow
                Action:
                  - dynamodb:PutItem
                  - dynamodb:GetItem
                  - dynamodb:UpdateItem
                  - dynamodb:DeleteItem
                  - dynamodb:Query
                  - dynamodb:Scan
                Resource: !GetAtt TaskForgeTasksTable.Arn

  # =========================================================================
  # COMPUTE LAYER (LAMBDA)
  # =========================================================================
  TaskApiLambdaFunction:
    Type: AWS::Lambda::Function
    Properties:
      FunctionName: TaskForgeAI-TaskApi
      Runtime: python3.13
      Handler: index.lambda_handler
      Role: !GetAtt LambdaExecutionRole.Arn
      Timeout: 10
      MemorySize: 128
      Environment:
        Variables:
          TABLE_NAME: !Ref TaskForgeTasksTable
      Code:
        ZipFile: |
          import json
          import os
          import logging
          from datetime import datetime, timezone
          import boto3
          from boto3.dynamodb.conditions import Key
          from botocore.exceptions import ClientError

          logger = logging.getLogger()
          logger.setLevel(logging.INFO)

          TABLE_NAME = os.environ.get("TABLE_NAME", "TaskForgeTasks")
          dynamodb = boto3.resource("dynamodb")
          table = dynamodb.Table(TABLE_NAME)

          CORS_HEADERS = {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Allow-Headers": "Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token",
              "Access-Control-Allow-Methods": "OPTIONS,GET,POST,PUT,DELETE"
          }

          def build_response(status_code: int, body: dict):
              return {
                  "statusCode": status_code,
                  "headers": CORS_HEADERS,
                  "body": json.dumps(body)
              }

          def lambda_handler(event, context):
              logger.info("Received event: %s", json.dumps(event))
              http_method = event.get("httpMethod")

              try:
                  if http_method == "POST":
                      return create_task(event)
                  elif http_method == "GET":
                      return get_tasks(event)
                  elif http_method == "PUT":
                      return update_task(event)
                  elif http_method == "DELETE":
                      return delete_task(event)
                  else:
                      return build_response(400, {"error": f"Unsupported HTTP method: {http_method}"})
              except ClientError as err:
                  logger.error("DynamoDB error: %s", err.response['Error']['Message'])
                  return build_response(500, {"error": "Database operation failed", "details": err.response['Error']['Message']})
              except Exception as exc:
                  logger.error("Unhandled exception: %s", str(exc))
                  return build_response(500, {"error": "Internal server error", "details": str(exc)})

          def create_task(event):
              body = json.loads(event.get("body", "{}"))
              user_id = body.get("userId")
              task_id = body.get("taskId")
              title = body.get("title")
              description = body.get("description", "")
              status = body.get("status", "PENDING")
              due_date = body.get("dueDate", "")

              if not user_id or not task_id or not title:
                  return build_response(400, {"error": "Missing required fields: userId, taskId, or title"})

              now = datetime.now(timezone.utc).isoformat()
              item = {
                  "userId": user_id,
                  "taskId": task_id,
                  "title": title,
                  "description": description,
                  "status": status,
                  "dueDate": due_date,
                  "createdAt": now,
                  "updatedAt": now
              }

              table.put_item(Item=item)
              logger.info("Created task %s for user %s", task_id, user_id)
              return build_response(201, {"message": "Task created successfully", "task": item})

          def get_tasks(event):
              query_params = event.get("queryStringParameters") or {}
              user_id = query_params.get("userId")

              if not user_id:
                  return build_response(400, {"error": "Query parameter 'userId' is required"})

              response = table.query(
                  KeyConditionExpression=Key("userId").eq(user_id)
              )

              items = response.get("Items", [])
              logger.info("Retrieved %d tasks for user %s", len(items), user_id)
              return build_response(200, {"userId": user_id, "tasks": items, "count": len(items)})

          def update_task(event):
              body = json.loads(event.get("body", "{}"))
              user_id = body.get("userId")
              task_id = body.get("taskId")
              title = body.get("title")
              description = body.get("description")
              status = body.get("status")
              due_date = body.get("dueDate")

              if not user_id or not task_id:
                  return build_response(400, {"error": "Missing required fields: userId or taskId"})

              now = datetime.now(timezone.utc).isoformat()
              update_expression = "SET updatedAt = :u"
              expression_attribute_values = {":u": now}
              expression_attribute_names = {}

              if title:
                  update_expression += ", #t = :t"
                  expression_attribute_values[":t"] = title
                  expression_attribute_names["#t"] = "title"
              if description is not None:
                  update_expression += ", #d = :d"
                  expression_attribute_values[":d"] = description
                  expression_attribute_names["#d"] = "description"
              if status:
                  update_expression += ", #s = :s"
                  expression_attribute_values[":s"] = status
                  expression_attribute_names["#s"] = "status"
              if due_date is not None:
                  update_expression += ", #dueDate = :dd"
                  expression_attribute_values[":dd"] = due_date
                  expression_attribute_names["#dueDate"] = "dueDate"

              kwargs = {
                  "Key": {"userId": user_id, "taskId": task_id},
                  "UpdateExpression": update_expression,
                  "ExpressionAttributeValues": expression_attribute_values,
                  "ReturnValues": "ALL_NEW"
              }

              if expression_attribute_names:
                  kwargs["ExpressionAttributeNames"] = expression_attribute_names

              response = table.update_item(**kwargs)
              logger.info("Updated task %s for user %s", task_id, user_id)
              return build_response(200, {"message": "Task updated successfully", "task": response.get("Attributes")})

          def delete_task(event):
              body = json.loads(event.get("body", "{}"))
              user_id = body.get("userId")
              task_id = body.get("taskId")

              if not user_id or not task_id:
                  return build_response(400, {"error": "Missing required fields: userId or taskId"})

              table.delete_item(
                  Key={
                      "userId": user_id,
                      "taskId": task_id
                  }
              )

              logger.info("Deleted task %s for user %s", task_id, user_id)
              return build_response(200, {"message": f"Task {task_id} deleted successfully"})
      Tags:
        - Key: Project
          Value: TaskForgeAI
        - Key: Environment
          Value: Production

# =========================================================================
# STACK OUTPUTS
# =========================================================================
Outputs:
  DynamoDBTableName:
    Description: "DynamoDB Table Name for Task management"
    Value: !Ref TaskForgeTasksTable
    Export:
      Name: TaskForgeAI-TableName

  LambdaExecutionRoleArn:
    Description: "ARN of the IAM Execution Role for Lambda functions"
    Value: !GetAtt LambdaExecutionRole.Arn
    Export:
      Name: TaskForgeAI-LambdaRoleArn

  LambdaFunctionArn:
    Description: "ARN of the Task API Lambda Function"
    Value: !GetAtt TaskApiLambdaFunction.Arn
    Export:
      Name: TaskForgeAI-LambdaArn