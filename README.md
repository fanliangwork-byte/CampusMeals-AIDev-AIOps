

\# CampusMeals — AI Dev \& AIOps



Author: Fan Liang



\## Project Overview

CampusMeals is a cloud-based food ordering application

that demonstrates an AI-assisted DevOps feedback loop

with human approval.



\## Architecture

\- Frontend: Angular and Amazon S3

\- Backend: Node.js, Express and Amazon EC2

\- Infrastructure: CloudFormation, ALB and Auto Scaling

\- Automation: CodePipeline and CodeBuild

\- Monitoring: CloudWatch, EventBridge and SNS

\- AI: Amazon Bedrock



\## AI Development Pipeline

GitHub Commit -> AI Review -> Human Approval

\-> Build -> CloudFormation Deploy



\## AIOps Pipeline

CloudWatch Alarm -> EventBridge -> AI Diagnosis

\-> Human Approval -> Apply Scaling Changes



The approved AIOps configuration is committed back

to GitHub by a human operator. The development

pipeline reviews and preserves the approved capacity.



\## Repository Structure

\- frontend/: Angular application

\- backend/: Express API

\- agents/: Coding Agent and AIOps Agent

\- infrastructure/: CloudFormation templates

\- scripts/: Initial deployment support

\- docs/: AI review and approved change records



\## Local Application

Start the backend:



&#x20;   cd backend

&#x20;   npm ci

&#x20;   node index.js



In another terminal, start the frontend:



&#x20;   cd frontend

&#x20;   npm ci

&#x20;   npm start



\## AWS Deployment

Prerequisites: AWS CLI, Node.js, GitHub connection,

IAM permissions and Amazon Bedrock model access.



The demonstration uses us-east-1.



1\. Deploy infrastructure/01-single-ec2.json.

2\. Upload the backend files to the application

&#x20;  artifact bucket and bootstrap the initial instance.

3\. Configure infrastructure/02-pipeline-deploy.json

&#x20;  with the GitHub connection, artifact bucket,

&#x20;  instance role and trusted client IPv4 CIDR.

4\. Configure infrastructure/04-aiops-pipeline.json

&#x20;  with the GitHub connection and approval email.

5\. Confirm the SNS email subscription.

6\. Build and upload the Angular frontend to S3

&#x20;  using the deployed ALB API endpoint.



Use your own AWS resource identifiers and parameters.

The initial bootstrap script requires updating its

artifact bucket and region for a different account.



The development pipeline uses main.

The original AIOps pipeline uses aiops-demo.



\## Verification

\- Both pipelines completed successfully.

\- A controlled CPU stress test triggered AIOps.

\- Approved maximum capacity increased from 1 to 2.

\- Two EC2 instances passed ALB health checks.

\- The development pipeline accepted and deployed

&#x20; the approved AIOps feedback.



\## Limitations

This is a controlled classroom demonstration.

Feedback commits require human involvement.

Additional AI recommendations require separate review.

The current feedback implementation is designed

for the demonstrated capacity change.

The frontend is deployed separately.

The CPU stress test is not a production traffic benchmark.

CloudFormation is used instead of CodeDeploy.



Review AWS costs and remove resources after testing.



