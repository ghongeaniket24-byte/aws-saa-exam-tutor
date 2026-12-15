// Per-topic learning resources: every plan task, flashcard and quiz question
// links to 1–3 concrete places to learn it. All URLs verified HTTP 200 on
// 2026-12-14. Kinds: docs = official AWS documentation, course = free course,
// cheat = Tutorials Dojo cheat sheet, practice = practice questions.
const D = (name, url) => ({ name, url, kind: "AWS docs" });
const C = (name, url) => ({ name, url, kind: "Free course" });
const H = (name, url) => ({ name, url, kind: "Cheat sheet" });

export const TOPIC_RESOURCES = {
  iam: { label: "IAM, accounts & Organizations", domain: "secure", links: [
    D("IAM User Guide — introduction", "https://docs.aws.amazon.com/IAM/latest/UserGuide/introduction.html"),
    D("AWS Organizations — introduction (OUs & SCPs)", "https://docs.aws.amazon.com/organizations/latest/userguide/orgs_introduction.html"),
    H("Tutorials Dojo: IAM cheat sheet", "https://tutorialsdojo.com/aws-iam-access-control-security-best-practices/"),
  ]},
  vpc: { label: "VPC networking (subnets, SG vs NACL, endpoints)", domain: "secure", links: [
    D("Amazon VPC User Guide — what is a VPC", "https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html"),
    D("Security groups vs network ACLs", "https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html"),
    H("Tutorials Dojo: VPC cheat sheet", "https://tutorialsdojo.com/amazon-vpc/"),
  ]},
  endpoints: { label: "VPC endpoints & PrivateLink (private AWS access)", domain: "secure", links: [
    D("What is AWS PrivateLink / VPC endpoints", "https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html"),
    D("NAT gateways (the costly alternative)", "https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html"),
  ]},
  ec2: { label: "EC2, EBS, EFS & placement groups", domain: "performing", links: [
    D("Amazon EC2 — concepts", "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html"),
    D("Amazon EBS — what is EBS", "https://docs.aws.amazon.com/ebs/latest/userguide/what-is-ebs.html"),
    H("Tutorials Dojo: EC2 cheat sheet", "https://tutorialsdojo.com/amazon-elastic-compute-cloud-amazon-ec2/"),
  ]},
  s3: { label: "S3 storage, classes & lifecycle", domain: "cost", links: [
    D("Amazon S3 User Guide — welcome", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html"),
    D("S3 storage classes explained", "https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html"),
    H("Tutorials Dojo: S3 cheat sheet", "https://tutorialsdojo.com/amazon-s3/"),
  ]},
  elb: { label: "Load balancing (ALB/NLB/GWLB), Auto Scaling & Route 53", domain: "resilient", links: [
    D("Elastic Load Balancing — what is load balancing", "https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/what-is-load-balancing.html"),
    D("EC2 Auto Scaling — what is Auto Scaling", "https://docs.aws.amazon.com/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html"),
    D("Route 53 — choosing a routing policy", "https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html"),
  ]},
  rds: { label: "RDS & Aurora (Multi-AZ vs read replicas)", domain: "resilient", links: [
    D("Amazon RDS User Guide — welcome", "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Welcome.html"),
    D("Amazon Aurora — overview", "https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/CHAP_AuroraOverview.html"),
    H("Tutorials Dojo: RDS cheat sheet", "https://tutorialsdojo.com/amazon-relational-database-service-amazon-rds/"),
  ]},
  dynamodb: { label: "DynamoDB (keys, GSI/LSI, DAX, capacity modes)", domain: "performing", links: [
    D("DynamoDB Developer Guide — introduction", "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Introduction.html"),
    D("DAX (DynamoDB Accelerator) in-memory cache", "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DAX.html"),
    H("Tutorials Dojo: DynamoDB cheat sheet", "https://tutorialsdojo.com/amazon-dynamodb/"),
  ]},
  analytics: { label: "ElastiCache, Redshift, Athena, EMR & Glue", domain: "performing", links: [
    D("ElastiCache for Redis — what is ElastiCache", "https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/WhatIs.html"),
    D("Amazon Athena — what is Athena (SQL on S3)", "https://docs.aws.amazon.com/athena/latest/ug/what-is.html"),
    D("Amazon Redshift — welcome (data warehouse)", "https://docs.aws.amazon.com/redshift/latest/mgmt/welcome.html"),
  ]},
  serverless: { label: "Lambda, API Gateway & Step Functions", domain: "performing", links: [
    D("AWS Lambda Developer Guide — welcome (limits inside)", "https://docs.aws.amazon.com/lambda/latest/dg/welcome.html"),
    D("API Gateway Developer Guide — welcome", "https://docs.aws.amazon.com/apigateway/latest/developerguide/welcome.html"),
    H("Tutorials Dojo: Lambda cheat sheet", "https://tutorialsdojo.com/aws-lambda/"),
  ]},
  messaging: { label: "SQS, SNS, EventBridge & Kinesis", domain: "resilient", links: [
    D("Amazon SQS Developer Guide — welcome", "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html"),
    D("Amazon SNS Developer Guide — welcome", "https://docs.aws.amazon.com/sns/latest/dg/welcome.html"),
    H("Tutorials Dojo: SQS cheat sheet", "https://tutorialsdojo.com/amazon-sqs/"),
  ]},
  monitoring: { label: "CloudWatch, CloudTrail, Config & security scanners", domain: "secure", links: [
    D("CloudWatch — what is CloudWatch (metrics/alarms)", "https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html"),
    D("CloudTrail User Guide (who did what)", "https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html"),
    D("GuardDuty — what is GuardDuty (threat detection)", "https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html"),
  ]},
  encryption: { label: "KMS, Secrets Manager, Parameter Store & ACM", domain: "secure", links: [
    D("AWS KMS Developer Guide — overview", "https://docs.aws.amazon.com/kms/latest/developerguide/overview.html"),
    D("Secrets Manager — introduction (automatic rotation)", "https://docs.aws.amazon.com/secretsmanager/latest/userguide/intro.html"),
    D("Systems Manager Parameter Store", "https://docs.aws.amazon.com/systems-manager/latest/userguide/systems-manager-parameter-store.html"),
  ]},
  edge: { label: "CloudFront, WAF, Shield & Global Accelerator", domain: "secure", links: [
    D("CloudFront Developer Guide — introduction", "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Introduction.html"),
    D("AWS WAF — what is WAF (SQLi/XSS blocking)", "https://docs.aws.amazon.com/waf/latest/developerguide/what-is-aws-waf.html"),
    H("Tutorials Dojo: CloudFront cheat sheet", "https://tutorialsdojo.com/amazon-cloudfront/"),
  ]},
  dr: { label: "Disaster recovery (RTO/RPO strategies)", domain: "resilient", links: [
    D("AWS whitepaper: DR options in the cloud", "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html"),
    D("Route 53 DNS failover & health checks", "https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/dns-failover.html"),
  ]},
  migration: { label: "Migration & hybrid (DMS, Snow, DataSync, Storage Gateway)", domain: "resilient", links: [
    D("AWS DMS User Guide — welcome (database migration)", "https://docs.aws.amazon.com/dms/latest/userguide/Welcome.html"),
    D("AWS DataSync — what is DataSync", "https://docs.aws.amazon.com/datasync/latest/userguide/what-is-datasync.html"),
    D("Storage Gateway FAQs — hybrid storage explained", "https://aws.amazon.com/storagegateway/faqs"),
  ]},
  cost: { label: "Cost optimization (Savings Plans, Spot, Budgets)", domain: "cost", links: [
    D("Savings Plans — what are Savings Plans", "https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html"),
    D("EC2 Spot Instances — using Spot", "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-spot-instances.html"),
    D("Trusted Advisor (find idle resources)", "https://docs.aws.amazon.com/awssupport/latest/user/trusted-advisor.html"),
  ]},
  wellarchitected: { label: "Well-Architected Framework (6 pillars)", domain: "cost", links: [
    D("Well-Architected Framework — welcome", "https://docs.aws.amazon.com/wellarchitected/latest/framework/framework.html"),
    H("Tutorials Dojo: Well-Architected cheat sheet", "https://tutorialsdojo.com/aws-well-architected-framework-design-principles/"),
  ]},
  hybrid: { label: "Hybrid connectivity (Direct Connect, VPN, Transit Gateway)", domain: "performing", links: [
    D("AWS Direct Connect — welcome", "https://docs.aws.amazon.com/directconnect/latest/UserGuide/Welcome.html"),
    D("Transit Gateway — what is a transit gateway", "https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html"),
    D("Global Accelerator — what is it", "https://docs.aws.amazon.com/global-accelerator/latest/dg/what-is-global-accelerator.html"),
  ]},
  containers: { label: "Containers (ECS, EKS, Fargate, ECR)", domain: "performing", links: [
    D("Amazon ECS Developer Guide — welcome", "https://docs.aws.amazon.com/AmazonECS/latest/developerguide/Welcome.html"),
    D("Amazon EKS — what is EKS (Kubernetes)", "https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html"),
  ]},
  practice: { label: "Practice exams & exam technique", domain: "resilient", links: [
    C("AWS Skill Builder — Official Practice Question Set SAA-C03 (free, 20 questions, direct link)", "https://skillbuilder.aws/learn/6NV91XYP1P/variant/N1HSPV1K17"),
    H("Tutorials Dojo: FREE SAA-C03 practice exam sampler (30 questions, direct link)", "https://portal.tutorialsdojo.com/courses/free-aws-certified-solutions-architect-associate-practice-exams-sampler/"),
    C("freeCodeCamp full SAA-C03 course (chapter timestamps)", "https://www.youtube.com/watch?v=c3Cn4xYfxJY"),
  ]},
  flashcards: { label: "Flashcards & spaced repetition", domain: "performing", links: [
    C("Anki shared SAA-C03 deck (296 cards)", "https://ankiweb.net/shared/info/1011207193"),
    H("Tutorials Dojo free sampler — includes bonus SAA-C03 flashcards", "https://portal.tutorialsdojo.com/courses/free-aws-certified-solutions-architect-associate-practice-exams-sampler/"),
  ]},
};

// Map a task title (including tasks created before topics existed) to a topic.
const TITLE_RULES = [
  [/diagnostic|skill builder|practice exam|timed|review|drill|mixed practice|practice questions|exam-day|onvue|traps list/i, "practice"],
  [/anki|flashcard/i, "flashcards"],
  [/dynamodb|dax/i, "dynamodb"],
  [/rds|aurora/i, "rds"],
  [/elasticache|redshift|athena|\bemr\b|glue/i, "analytics"],
  [/lambda|api gateway|step functions/i, "serverless"],
  [/sqs|sns|eventbridge|kinesis|messaging/i, "messaging"],
  [/cloudwatch|cloudtrail|config|guardduty|inspector|macie|security hub|which-service/i, "monitoring"],
  [/kms|secrets manager|parameter store|\bacm\b|encryption/i, "encryption"],
  [/waf|shield|cloudfront|edge security/i, "edge"],
  [/disaster|\bdr\b|rto|rpo|pilot light|warm standby/i, "dr"],
  [/migration|\bdms\b|snow|datasync|storage gateway/i, "migration"],
  [/cost|savings plans|spot|graviton|trusted advisor|budgets/i, "cost"],
  [/well-architected/i, "wellarchitected"],
  [/direct connect|\bvpn\b|transit gateway|global accelerator|hybrid/i, "hybrid"],
  [/container|\becs\b|\beks\b|fargate|\becr\b/i, "containers"],
  [/endpoint|privatelink/i, "endpoints"],
  [/\bvpc\b|subnet|nacl|security group|route table/i, "vpc"],
  [/\biam\b|organizations|\bscp/i, "iam"],
  [/\bs3\b/i, "s3"],
  [/load balanc|\balb\b|\bnlb\b|auto scaling|route 53/i, "elb"],
  [/\bec2\b|\bebs\b|\befs\b|placement/i, "ec2"],
];
export function topicForTask(task) {
  if (task?.topic && TOPIC_RESOURCES[task.topic]) return task.topic;
  const title = task?.title || "";
  for (const [re, key] of TITLE_RULES) if (re.test(title)) return key;
  return null;
}

// Flashcard index (0-based, matching lib/content.js order) → topic key.
export const CARD_TOPICS = [
  "vpc", "edge", "encryption", "monitoring", "monitoring", "edge", "encryption", "iam", "endpoints", "ec2",
  "rds", "dr", "messaging", "elb", "rds", "elb", "ec2", "elb", "dynamodb", "dr",
  "elb", "serverless", "analytics", "dynamodb", "dynamodb", "analytics", "messaging", "edge", "ec2", "serverless",
  "s3", "cost", "cost", "endpoints", "dynamodb", "cost", "cost", "ec2", "serverless", "rds",
];
// Quiz question index (0-based) → topic key.
export const QUIZ_TOPICS = [
  "endpoints", "encryption", "monitoring", "edge", "iam", "edge",
  "rds", "dr", "messaging", "elb", "ec2", "elb",
  "elb", "containers", "dynamodb", "analytics", "analytics", "elb",
  "s3", "cost", "cost", "endpoints", "cost", "dynamodb",
];
