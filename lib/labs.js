// Labs module content: architecture-simulator scenarios + guided hands-on labs.
// Simulator scenarios come in three interaction kinds:
//   place  — tap/drag components into architecture slots, then validate
//   config — toggle settings on/off, then validate
//   decide — a series of client briefs, pick the best design each round
// Every choice carries plain-English teaching feedback. Acronyms are expanded
// on first use in the text, and the app's term tooltips work on top of that.

export const SCENARIOS = [
  {
    id: "vpc-design",
    kind: "place",
    icon: "🌐",
    title: "Design a VPC (Virtual Private Cloud)",
    domain: "secure",
    minutes: 6,
    brief:
      "Your company is launching a web app. Build its network: a Virtual Private Cloud (VPC) — your own private slice of AWS — spread across two Availability Zones (AZs, separate data-center groups) so one AZ failing doesn't take you down. The public web servers must be reachable from the internet; the database must NOT be. Private servers still need to download software updates from the internet.",
    how: "Tap a component in the palette, then tap the slot where it belongs (or drag it there on desktop). Tap a placed component to remove it. When your design is ready, press Validate.",
    slots: [
      { id: "edge", label: "🌍 Internet edge of the VPC", hint: "What connects your VPC to the internet?", accepts: ["igw"] },
      { id: "pub-a", label: "Public subnet — AZ-a", hint: "Reachable from the internet", accepts: ["web-a", "nat"] },
      { id: "pub-b", label: "Public subnet — AZ-b", hint: "Reachable from the internet", accepts: ["web-b"] },
      { id: "priv-a", label: "Private subnet — AZ-a", hint: "No direct internet access", accepts: ["db-a"] },
      { id: "priv-b", label: "Private subnet — AZ-b", hint: "No direct internet access", accepts: ["db-b"] },
    ],
    palette: [
      { id: "igw", label: "Internet Gateway (IGW)", why: "Correct. The Internet Gateway is the VPC's front door to the internet — public subnets route traffic through it. Without it, nothing in the VPC can talk to the internet at all." },
      { id: "web-a", label: "Web server (EC2) #1", why: "Correct. Web servers belong in public subnets so users' browsers can reach them, and having one in each AZ means the site survives losing a whole AZ." },
      { id: "web-b", label: "Web server (EC2) #2", why: "Correct. The second web server in AZ-b is your insurance: if AZ-a fails, this one keeps serving traffic." },
      { id: "nat", label: "NAT Gateway", why: "Correct. A Network Address Translation (NAT) Gateway sits in a PUBLIC subnet and lets private-subnet servers reach OUT to the internet (for updates) while blocking anyone from connecting IN. Exam trap: the NAT Gateway itself must live in a public subnet." },
      { id: "db-a", label: "Database (RDS) primary", why: "Correct. Databases go in private subnets — no route from the internet, so attackers can't even knock on the door. Only your web servers can reach it inside the VPC." },
      { id: "db-b", label: "Database (RDS) standby", why: "Correct. The standby copy in AZ-b (Multi-AZ) takes over automatically if AZ-a fails. Note: a standby is for availability, not for speeding up reads — that's a read replica, a classic exam distinction." },
      { id: "db-public", label: "Database with a public IP address", distractor: true, why: "Dangerous. A database with a public IP is reachable from the whole internet — one weak password and your data is gone. Databases belong in private subnets with no public address, ever. This is one of the most-tested security rules on the exam." },
      { id: "single-az", label: "Put everything in AZ-a to save money", distractor: true, why: "False economy. A single AZ is a single point of failure — one data-center problem and your whole app is down. Spreading across two AZs is the baseline for almost every exam answer about availability." },
    ],
    teach: "The pattern to remember: public subnets = things the internet must reach (web servers, load balancers, NAT Gateway). Private subnets = everything else (databases, app servers). Two AZs minimum. On the exam, any answer that puts a database in a public subnet is wrong.",
  },
  {
    id: "ha-web-tier",
    kind: "place",
    icon: "⚖️",
    title: "Highly Available Web Tier",
    domain: "resilient",
    minutes: 6,
    brief:
      "A shopping site gets 10× traffic during sales and must never go down. Design the web tier: traffic must be spread across servers, unhealthy servers replaced automatically, and the tier must scale out when busy and in when quiet. Servers should not be directly reachable from the internet — only through the front door.",
    how: "Tap a component, then tap its slot (or drag). Tap a placed component to remove it. Press Validate when ready.",
    slots: [
      { id: "front", label: "🌍 Front door (public subnets, both AZs)", hint: "Users connect here", accepts: ["alb"] },
      { id: "tier-a", label: "Web tier — private subnet AZ-a", hint: "Servers live here", accepts: ["asg-a"] },
      { id: "tier-b", label: "Web tier — private subnet AZ-b", hint: "Servers live here", accepts: ["asg-b"] },
      { id: "control", label: "⚙️ Control plane", hint: "Watches health, scales the fleet", accepts: ["asg-policy", "health"] },
    ],
    palette: [
      { id: "alb", label: "Application Load Balancer (ALB)", why: "Correct. The ALB is the single front door: it spreads incoming requests across healthy servers in both AZs and stops sending traffic to any server that fails its health check." },
      { id: "asg-a", label: "Auto Scaling group instances (AZ-a)", why: "Correct. Servers run in private subnets behind the ALB — users can only reach them through the load balancer, never directly. That shrinks your attack surface." },
      { id: "asg-b", label: "Auto Scaling group instances (AZ-b)", why: "Correct. Instances in both AZs mean losing one AZ only halves capacity instead of causing an outage; the ALB routes around the failure." },
      { id: "asg-policy", label: "Auto Scaling policy (target tracking on CPU)", why: "Correct. The Auto Scaling group (ASG) adds instances when CPU (central processing unit) load rises and removes them when it falls — you pay for peak capacity only during the sale." },
      { id: "health", label: "ALB health checks + ASG self-healing", why: "Correct. Health checks detect a sick instance, the ALB stops sending it traffic, and the ASG terminates and replaces it automatically. No human pager required at 3 a.m." },
      { id: "single-big", label: "One very large EC2 instance", distractor: true, why: "Scaling UP (a bigger server) has a ceiling and a single point of failure. The exam almost always wants scaling OUT — many smaller instances behind a load balancer — for availability and elasticity." },
      { id: "public-ec2", label: "Give every instance a public IP", distractor: true, why: "That bypasses the load balancer and exposes every server directly to the internet. Instances behind an ALB belong in private subnets; the ALB is the only public face." },
      { id: "manual", label: "Manually launch extra instances during sales", distractor: true, why: "Manual scaling is slow, forgettable, and exactly what Auto Scaling exists to replace. Exam answers favor automation over humans watching dashboards." },
    ],
    teach: "The resilient web tier recipe: ALB in public subnets → ASG instances in private subnets across 2+ AZs → health checks + target-tracking scaling. If a question says 'highly available and scalable web tier', this is the answer shape.",
  },
  {
    id: "secure-s3",
    kind: "config",
    icon: "🪣",
    title: "Lock Down an S3 Bucket",
    domain: "secure",
    minutes: 5,
    brief:
      "A bucket in Amazon S3 (Simple Storage Service) holds customer invoices — private documents that must never be public. Configure the bucket's security settings. Turn ON every protection that belongs, and leave OFF anything that would expose the data or doesn't help.",
    how: "Tap each setting to toggle it on or off, then press Validate. Think like an auditor: what could leak these invoices?",
    options: [
      { id: "bpa", label: "Block Public Access (all four settings)", correct: true, why: "Essential. Block Public Access is the master switch that overrides any policy or ACL that would make the bucket public. Turning it on at account level is the standard guardrail — the exam loves it." },
      { id: "tls", label: "Bucket policy: deny any request not using TLS (Transport Layer Security)", correct: true, why: "Correct. This forces encrypted connections (HTTPS) so invoices can't be intercepted in transit. In policy language: deny when aws:SecureTransport is false." },
      { id: "kms", label: "Default encryption with SSE-KMS (Server-Side Encryption with Key Management Service)", correct: true, why: "Correct. Every object is encrypted at rest with a managed key, and KMS gives you an audit trail of who used the key. SSE-S3 would also encrypt, but KMS adds access control and logging the exam asks about." },
      { id: "versioning", label: "Versioning + MFA Delete (Multi-Factor Authentication Delete)", correct: true, why: "Correct. Versioning keeps old copies if an invoice is overwritten or deleted, and MFA Delete means even an admin needs a second factor to permanently erase versions. Protection against accidents and ransomware." },
      { id: "logging", label: "Server access logging + CloudTrail data events", correct: true, why: "Correct. If someone does access the invoices, you want a record of who, when, and from where. Auditing is a recurring exam theme for sensitive data." },
      { id: "public-read", label: "ACL (Access Control List): public-read", correct: false, why: "Never. Public-read means anyone on the internet can download every invoice. ACLs are the legacy way to grant access; modern answers use bucket policies and Block Public Access instead." },
      { id: "website", label: "Static website hosting enabled", correct: false, why: "Wrong tool. Website hosting is for public web pages and requires public read access — the opposite of what private invoices need." },
      { id: "presigned-all", label: "Give every employee a pre-signed URL valid for 7 days", correct: false, why: "Pre-signed URLs are for short, specific sharing (minutes to hours). Handing out week-long bearer links to everyone means anyone who gets a link has the data, with no way to revoke it. Use IAM (Identity and Access Management) permissions instead." },
    ],
    teach: "Private bucket checklist: Block Public Access ON, TLS-only policy, encryption at rest (KMS for audit), versioning, logging. Anything with the word 'public' in it is wrong for private data — that single heuristic answers many exam questions.",
  },
  {
    id: "dr-strategy",
    kind: "decide",
    icon: "🛟",
    title: "Pick the Disaster Recovery Strategy",
    domain: "resilient",
    minutes: 6,
    brief:
      "Three clients, three budgets. For each, pick the Disaster Recovery (DR) strategy that meets their Recovery Time Objective (RTO — how fast they must be back) and Recovery Point Objective (RPO — how much data they can afford to lose) at the lowest cost. Over-engineering wastes money; under-engineering misses the target.",
    how: "Read each client brief and pick one strategy. You get feedback immediately, then move to the next client.",
    rounds: [
      {
        brief: "Client 1 — a small internal wiki. RTO: 24 hours is fine. RPO: losing a day of edits is acceptable. Budget: as cheap as possible.",
        options: [
          { id: "backup", label: "Backup & Restore", correct: true, why: "Correct. Back up data to S3 in another Region and rebuild only if disaster strikes. Slowest recovery, cheapest cost — perfect when a day of downtime is acceptable." },
          { id: "pilot", label: "Pilot Light", correct: false, why: "Works, but overkill: keeping a database replica running 24/7 costs money every month for a wiki that can wait a day. Match the strategy to the RTO/RPO, not to fear." },
          { id: "warm", label: "Warm Standby", correct: false, why: "Far too expensive here. A scaled-down live copy running constantly is for minutes-level RTO, not 24 hours." },
          { id: "multi", label: "Multi-Site Active/Active", correct: false, why: "The most expensive option — full duplicate infrastructure serving traffic in two Regions. Justified for banks, not internal wikis." },
        ],
      },
      {
        brief: "Client 2 — an e-commerce store. RTO: back within 1 hour. RPO: at most a few minutes of orders lost. Budget: moderate — they can pay for the database to be replicated, but not a full second fleet of servers.",
        options: [
          { id: "backup", label: "Backup & Restore", correct: false, why: "Too slow and too lossy: restoring from backups would blow past the 1-hour RTO and lose far more than a few minutes of orders." },
          { id: "pilot", label: "Pilot Light", correct: true, why: "Correct. The database is replicated live (so almost no orders are lost), while servers stay off until disaster — then they boot and scale up within the hour. The classic middle-ground answer." },
          { id: "warm", label: "Warm Standby", correct: false, why: "Would work and recover faster, but running a live scaled-down fleet costs more than this client needs to spend. Pilot Light meets both numbers for less." },
          { id: "multi", label: "Multi-Site Active/Active", correct: false, why: "Meets the targets with room to spare, but doubles infrastructure cost. The exam rewards the cheapest strategy that meets RTO/RPO." },
        ],
      },
      {
        brief: "Client 3 — a payment processor. RTO: seconds. RPO: zero — not one transaction may be lost. Budget: whatever it takes; downtime costs more.",
        options: [
          { id: "backup", label: "Backup & Restore", correct: false, why: "Hours of downtime and lost transactions. Nowhere near seconds/zero." },
          { id: "pilot", label: "Pilot Light", correct: false, why: "Booting servers takes minutes, not seconds — misses the RTO even though data loss is small." },
          { id: "warm", label: "Warm Standby", correct: false, why: "Close: scaling up a standby takes minutes. Still not seconds, and synchronous zero-loss replication isn't guaranteed." },
          { id: "multi", label: "Multi-Site Active/Active", correct: true, why: "Correct. Both Regions serve live traffic with synchronous data replication, so a Region failure is a non-event: seconds to reroute, zero transactions lost. Expensive — and worth it here." },
        ],
      },
    ],
    teach: "The DR ladder, cheapest→fastest: Backup & Restore (hours) → Pilot Light (tens of minutes) → Warm Standby (minutes) → Multi-Site Active/Active (seconds, zero loss). Exam rule: pick the cheapest rung that meets the stated RTO and RPO.",
  },
  {
    id: "cost-optimization",
    kind: "decide",
    icon: "💰",
    title: "Cut the Bill Without Breaking Anything",
    domain: "cost",
    minutes: 6,
    brief:
      "Finance wants the AWS bill down. For each workload, pick the purchasing or storage choice that saves the most money while still meeting the requirement. Watch for traps: the cheapest option is wrong if it breaks the workload.",
    how: "Read each workload and pick one option. Immediate feedback, then the next workload.",
    rounds: [
      {
        brief: "Workload 1 — nightly batch jobs that run for 2 hours, can be interrupted and restarted anytime, and must finish by morning. No deadline pressure hour-to-hour.",
        options: [
          { id: "spot", label: "Spot Instances", correct: true, why: "Correct. Spot uses spare AWS capacity at up to 90% off, but instances can be reclaimed with 2 minutes' notice. Interruptible batch work is the textbook Spot use case." },
          { id: "ondemand", label: "On-Demand Instances", correct: false, why: "Works, but you're paying full price for flexibility you don't need. The workload tolerates interruption — that's exactly what Spot discounts reward." },
          { id: "reserved", label: "3-year Reserved Instances", correct: false, why: "Reservations pay off for steady 24/7 usage. Committing for 3 years to cover a 2-hour nightly job wastes most of the commitment." },
          { id: "dedicated", label: "Dedicated Hosts", correct: false, why: "The most expensive option — physical servers reserved for you alone, meant for licensing/compliance needs, not cheap batch." },
        ],
      },
      {
        brief: "Workload 2 — the production database server, running 24/7, same size for at least the next year, business-critical and must never be interrupted.",
        options: [
          { id: "spot", label: "Spot Instances", correct: false, why: "Dangerous. Spot can be reclaimed at any time — fine for batch, unacceptable for the production database." },
          { id: "ondemand", label: "On-Demand Instances", correct: false, why: "Safe but wasteful: steady 24/7 usage is exactly what commitment discounts are for. You'd overpay by roughly 40–70%." },
          { id: "savings", label: "Savings Plans (1-year commitment)", correct: true, why: "Correct. Commit to a steady hourly spend for a year and save ~40%+, with flexibility to change instance families. Steady-state production = commitment discount." },
          { id: "lambda", label: "Move it to Lambda", correct: false, why: "Lambda (serverless functions) can't host a long-running database server — functions are short-lived and stateless. Wrong tool entirely." },
        ],
      },
      {
        brief: "Workload 3 — 50 TB of compliance archives. Auditors might request a file once a year and can wait 12 hours for it. Files must be kept for 7 years and cannot be deleted early.",
        options: [
          { id: "standard", label: "S3 Standard", correct: false, why: "The most expensive storage tier, designed for frequent access. Paying Standard prices for once-a-year access is the classic waste." },
          { id: "ia", label: "S3 Standard-IA (Infrequent Access)", correct: false, why: "Cheaper than Standard, but still priced for millisecond retrieval you don't need — auditors can wait 12 hours." },
          { id: "glacier", label: "S3 Glacier Deep Archive + Object Lock", correct: true, why: "Correct. Deep Archive is the cheapest storage AWS offers (retrieval in ~12 hours fits the requirement), and Object Lock prevents deletion before the 7-year retention expires — exactly what compliance archives need." },
          { id: "ebs", label: "EBS (Elastic Block Store) volumes", correct: false, why: "Block storage attached to servers — far more expensive per GB than S3 archive tiers and not designed for 50 TB of cold archives." },
        ],
      },
    ],
    teach: "Cost pattern-matching: interruptible → Spot. Steady 24/7 → Savings Plans / Reserved. Rarely accessed archives → Glacier Deep Archive. The exam always states the tolerance (interruption, retrieval time) that points at the answer — find that clue first.",
  },
  {
    id: "database-choice",
    kind: "decide",
    icon: "🗄️",
    title: "Choose the Right Database",
    domain: "performing",
    minutes: 6,
    brief:
      "Three apps, three very different data shapes. Pick the database service that fits each access pattern. The exam rarely asks 'which database is best' — it describes a workload and expects you to recognize the match.",
    how: "Read each app description and pick one database. Immediate feedback, then the next app.",
    rounds: [
      {
        brief: "App 1 — a mobile game leaderboard: millions of players, simple key-based lookups ('what is player X's score?'), single-digit-millisecond latency at any scale, no complex joins.",
        options: [
          { id: "dynamo", label: "Amazon DynamoDB", correct: true, why: "Correct. DynamoDB is the serverless NoSQL (non-relational) key-value database built for exactly this: massive scale, predictable single-digit-millisecond lookups by key, no servers to manage." },
          { id: "rds", label: "Amazon RDS (Relational Database Service) — MySQL", correct: false, why: "A relational database can do it, but you'd manage instance sizing and it scales vertically first. For simple key lookups at millions of users, DynamoDB is the intended answer." },
          { id: "redshift", label: "Amazon Redshift", correct: false, why: "Redshift is a data warehouse for analytics over huge datasets — queries take seconds to minutes, not the milliseconds a leaderboard needs." },
          { id: "elasticache", label: "Amazon ElastiCache alone", correct: false, why: "ElastiCache is an in-memory cache, not a durable system of record — data can be evicted. It can speed up a database, not replace one." },
        ],
      },
      {
        brief: "App 2 — an accounting system: complex transactions across invoices, payments, and ledgers; data must be perfectly consistent; lots of JOIN queries and reports; moderate, predictable load.",
        options: [
          { id: "dynamo", label: "Amazon DynamoDB", correct: false, why: "DynamoDB has no JOINs and limited transaction patterns across tables. Accounting integrity across related tables is relational territory." },
          { id: "aurora", label: "Amazon Aurora (MySQL/PostgreSQL-compatible)", correct: true, why: "Correct. Aurora is AWS's cloud-native relational database: full SQL (Structured Query Language), transactions and JOINs, with storage that replicates across 3 AZs and read replicas for reports." },
          { id: "s3", label: "Store records as files in S3", correct: false, why: "Object storage has no transactions, no JOINs, no consistency guarantees for accounting. Files are not a database." },
          { id: "documentdb", label: "Amazon DocumentDB", correct: false, why: "A document (JSON) database — good for flexible documents, wrong for strict relational integrity across ledgers." },
        ],
      },
      {
        brief: "App 3 — a social network feature: 'friends of friends who liked this post'. The data is all about relationships between users, posts, and likes, and queries traverse those connections several levels deep.",
        options: [
          { id: "rds", label: "Amazon RDS with many JOINs", correct: false, why: "Relational JOINs across relationship tables get exponentially slower as you traverse deeper. The workload is a graph, not tables." },
          { id: "dynamo", label: "Amazon DynamoDB", correct: false, why: "Key-value lookups are fast, but multi-level relationship traversal isn't DynamoDB's model — you'd be hand-building graph logic in app code." },
          { id: "neptune", label: "Amazon Neptune", correct: true, why: "Correct. Neptune is the managed graph database — nodes and edges are its native model, so 'friends of friends' traversals are fast and natural. Graph-shaped question → Neptune." },
          { id: "opensearch", label: "Amazon OpenSearch", correct: false, why: "OpenSearch is for full-text search and log analytics, not relationship traversal." },
        ],
      },
    ],
    teach: "Database recognition guide: key-value at massive scale → DynamoDB. SQL, JOINs, transactions → RDS/Aurora. Relationships/graph → Neptune. Analytics warehouse → Redshift. Cache → ElastiCache. The question describes the access pattern; your job is just to name the match.",
  },
];

export const GUIDED_LABS = [
  {
    id: "lab-ec2",
    icon: "🖥️",
    title: "Launch Your First EC2 Instance",
    domain: "resilient",
    minutes: 25,
    goal: "Launch a small virtual server (EC2 — Elastic Compute Cloud), connect to it, serve a web page, and terminate it cleanly. This is the single most foundational AWS skill.",
    prereq: "An AWS account with Free Tier (new accounts get 750 hours/month of a small instance free for 12 months). No prior experience needed.",
    cost: "Free if you use t2.micro/t3.micro and terminate within the hour. A forgotten running instance is the #1 beginner bill surprise — the cleanup step is not optional.",
    links: [
      { name: "EC2 Console — launch instance", url: "https://console.aws.amazon.com/ec2/home#LaunchInstances:" },
      { name: "EC2 getting-started docs", url: "https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/EC2_GetStarted.html" },
    ],
    steps: [
      "Open the EC2 Console link above and click 'Launch instance'. Name it: my-first-server.",
      "Application and OS Images: choose Amazon Linux 2023 (marked 'Free tier eligible').",
      "Instance type: t2.micro or t3.micro (whichever says 'Free tier eligible').",
      "Key pair: choose 'Create new key pair', name it my-key, download the .pem file and keep it safe — you cannot download it again.",
      "Network settings → Edit: keep the default VPC. Under 'Firewall (security groups)', allow SSH traffic from 'My IP' only, and allow HTTP traffic from anywhere (so you can see your web page).",
      "Click 'Launch instance', then 'View all instances'. Wait until Instance state = Running and Status check = 2/2 passed (about 2 minutes).",
      "Select the instance and click 'Connect' → 'EC2 Instance Connect' → Connect. A terminal opens in your browser — no software to install.",
      "In the terminal, install a web server: sudo dnf install -y httpd && sudo systemctl start httpd && echo '<h1>Hello from my first server</h1>' | sudo tee /var/www/html/index.html",
      "Back in the console, copy the instance's Public IPv4 address and open http://<that-address> in a new browser tab. You should see your page.",
    ],
    cleanup: [
      "EC2 Console → Instances → select my-first-server → Instance state → Terminate instance. Confirm.",
      "Wait until the state shows 'Terminated'. Terminated instances cost nothing; merely 'stopped' ones still charge for their disk.",
    ],
    checks: [
      { q: "Why did we allow SSH only from 'My IP' but HTTP from anywhere?", options: ["SSH is slower than HTTP", "SSH is the admin door — restrict it; HTTP is the public web page — open it", "AWS requires it", "It saves money"], answer: 1, why: "Security groups are firewalls. Admin access (SSH, port 22) should be restricted to you; the web page (HTTP, port 80) is meant for everyone. This least-privilege thinking is tested constantly." },
      { q: "What happens to cost if you STOP the instance instead of terminating it?", options: ["Nothing — stopped is free", "You still pay for the attached EBS disk storage", "You pay double", "AWS deletes it automatically"], answer: 1, why: "Stopped instances don't charge for compute, but their EBS volumes still exist and still bill. Terminate when you're done learning." },
    ],
  },
  {
    id: "lab-s3-website",
    icon: "🌐",
    title: "Host a Static Website on S3",
    domain: "cost",
    minutes: 20,
    goal: "Publish a web page from an S3 bucket (Simple Storage Service) — the cheapest hosting on AWS, and the pattern behind countless exam questions about static content.",
    prereq: "An AWS account. You'll create one small HTML file on your computer.",
    cost: "Pennies. S3 Free Tier includes 5 GB storage and 20,000 GET requests/month. Delete the bucket at the end to be safe.",
    links: [
      { name: "S3 Console — create bucket", url: "https://console.aws.amazon.com/s3/bucket/create" },
      { name: "S3 static website hosting docs", url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html" },
    ],
    steps: [
      "Create a file named index.html on your computer containing: <h1>My S3 website works</h1>",
      "Open the S3 Console link → Create bucket. Bucket names are globally unique — try my-website-<yourname>-123. Pick a Region near you.",
      "Uncheck 'Block all public access' and acknowledge the warning. (A public website bucket is the deliberate exception to the private-bucket rule — this bucket holds only a public web page, nothing sensitive.)",
      "Create the bucket, open it, and Upload your index.html.",
      "Go to the bucket's Properties tab → Static website hosting → Edit → Enable. Index document: index.html. Save, and note the website endpoint URL shown.",
      "Go to Permissions → Bucket policy → Edit, and paste a policy that allows public read of objects (the docs link above has the exact JSON — replace the bucket name with yours). Save.",
      "Open the website endpoint URL in your browser. Your page should load.",
    ],
    cleanup: [
      "S3 Console → select the bucket → Empty (type 'permanently delete' to confirm), then Delete the bucket.",
    ],
    checks: [
      { q: "Why did the page return '403 Forbidden' until you added the bucket policy?", options: ["S3 was down", "Objects are private by default; website hosting alone doesn't grant read permission", "The file name was wrong", "You needed a bigger bucket"], answer: 1, why: "Enabling website hosting creates the endpoint, but a bucket policy must still grant s3:GetObject to the public. Default-private is the S3 security model." },
      { q: "A company wants its public marketing site cheap and highly available, with HTTPS and a custom domain. Best exam answer?", options: ["EC2 instance running Apache", "S3 static hosting + CloudFront + ACM certificate + Route 53", "RDS database", "Lambda function"], answer: 1, why: "S3 + CloudFront (CDN — Content Delivery Network) is the canonical static-site architecture: cheap, global, HTTPS via ACM (AWS Certificate Manager), DNS via Route 53." },
    ],
  },
  {
    id: "lab-vpc",
    icon: "🧱",
    title: "Build a VPC from Scratch",
    domain: "secure",
    minutes: 30,
    goal: "Create your own Virtual Private Cloud with public and private subnets across two Availability Zones, an Internet Gateway, and route tables — the exact design from the simulator scenario, for real.",
    prereq: "An AWS account. Doing the VPC simulator scenario first makes this much easier.",
    cost: "Free. VPCs, subnets, route tables, and Internet Gateways cost nothing. (NAT Gateways DO cost ~$32/month — this lab deliberately skips creating one; note where it would go.)",
    links: [
      { name: "VPC Console — create VPC", url: "https://console.aws.amazon.com/vpcconsole/home#CreateVpc:" },
      { name: "VPC getting-started docs", url: "https://docs.aws.amazon.com/vpc/latest/userguide/vpc-getting-started.html" },
    ],
    steps: [
      "Open the VPC Console link → Create VPC. Choose 'VPC and more' — the wizard builds subnets, route tables, and an Internet Gateway in one screen.",
      "Name tag: my-lab-vpc. IPv4 CIDR block: 10.0.0.0/16 (CIDR — Classless Inter-Domain Routing — notation for the address range; /16 gives you 65,536 addresses).",
      "Number of Availability Zones: 2. Public subnets: 2. Private subnets: 2.",
      "NAT gateways: choose 'None' (this is the costly part — in production you'd pick 1 per AZ for high availability). VPC endpoints: None. Click Create VPC.",
      "Explore what was built: open Subnets — you should see 2 public + 2 private. Note their CIDR blocks (10.0.0.0/24, 10.0.1.0/24, …).",
      "Open Route Tables. The public route table has a route 0.0.0.0/0 → igw-xxxx (the Internet Gateway). The private route tables have only the local route — that's precisely what makes them private.",
      "Open Internet Gateways and confirm yours is 'Attached' to my-lab-vpc.",
    ],
    cleanup: [
      "VPC Console → Your VPCs → select my-lab-vpc → Actions → Delete VPC. The wizard-created subnets, route tables, and gateway are removed with it.",
    ],
    checks: [
      { q: "What single thing makes a subnet 'public' rather than 'private'?", options: ["Its name contains 'public'", "Its route table has a route to an Internet Gateway", "It has more IP addresses", "It's in AZ-a"], answer: 1, why: "Public vs private is purely about routing: a route to the IGW makes it public. Names are just labels. This is a favorite exam trap." },
      { q: "Private-subnet servers need software updates from the internet but must not accept inbound connections. What do you add, and where?", options: ["Internet Gateway in the private subnet", "NAT Gateway in a public subnet + route from private route table", "Public IPs on the servers", "A second VPC"], answer: 1, why: "The NAT Gateway lives in a public subnet and translates outbound-only traffic. Private route tables point 0.0.0.0/0 at the NAT Gateway instead of the IGW." },
    ],
  },
  {
    id: "lab-iam",
    icon: "🔑",
    title: "IAM Users, Groups & Policies",
    domain: "secure",
    minutes: 20,
    goal: "Create an IAM (Identity and Access Management) user the safe way: permissions through a group, MFA (Multi-Factor Authentication) enabled, and see how policies grant and deny. IAM is Domain 1's biggest topic.",
    prereq: "An AWS account where you can sign in as the root user or an admin. Never use the root user for daily work — this lab is how you stop.",
    cost: "Free. IAM itself never charges.",
    links: [
      { name: "IAM Console — users", url: "https://console.aws.amazon.com/iam/home#/users" },
      { name: "IAM getting-started docs", url: "https://docs.aws.amazon.com/IAM/latest/UserGuide/getting-started.html" },
    ],
    steps: [
      "Open the IAM Console link → User groups → Create group. Name: Developers. Attach the AWS managed policy 'PowerUserAccess' (everything except IAM/billing admin) — or 'ReadOnlyAccess' if you prefer to just look around.",
      "Go to Users → Create user. Name: alex-dev. Check 'Provide user access to the AWS Management Console', set a custom password, and require a password reset at next sign-in.",
      "Add alex-dev to the Developers group (never attach policies directly to a user — groups are how permissions scale). Finish creating the user and note the sign-in URL.",
      "Open the new user → Security credentials → Assign MFA device. Use an authenticator app on your phone (Google Authenticator, Authy, 1Password…).",
      "Sign out, then sign in as alex-dev using the account sign-in URL. Confirm MFA is prompted, then try opening the IAM console — with PowerUserAccess you can view but not change IAM. That boundary is the policy working.",
      "Back as admin: IAM → Policies → open PowerUserAccess and read its JSON. Find the 'NotAction' element — it allows everything EXCEPT the listed actions. Reading policy JSON fluently is an exam superpower.",
    ],
    cleanup: [
      "IAM → Users → alex-dev → Delete (deactivate the MFA device first if prompted). Then delete the Developers group.",
    ],
    checks: [
      { q: "Why attach policies to groups instead of directly to users?", options: ["Groups are cheaper", "Manage permissions once per role; users inherit — scalable and auditable", "Direct attachment is impossible", "Groups log in faster"], answer: 1, why: "Best practice: permissions follow job roles via groups. Moving a person between teams = change group membership, not hunt down individual policies." },
      { q: "A policy has Allow s3:* and another attached policy has Deny s3:DeleteBucket. Can the user delete a bucket?", options: ["Yes — Allow wins", "No — explicit Deny always wins", "Only on Tuesdays", "It depends on order"], answer: 1, why: "IAM evaluation: an explicit Deny overrides any Allow, always. This rule answers a whole family of exam questions." },
    ],
  },
  {
    id: "lab-rds",
    icon: "🐘",
    title: "RDS Database with Multi-AZ",
    domain: "resilient",
    minutes: 30,
    goal: "Create a managed relational database with Amazon RDS (Relational Database Service), turn on Multi-AZ standby, and understand what it does — and doesn't — protect you from.",
    prereq: "An AWS account. Free Tier includes 750 hours/month of a small RDS instance for 12 months — but Multi-AZ doubles usage, so keep this lab short and delete promptly.",
    cost: "Free Tier covers a single-AZ db.t3.micro; Multi-AZ standby consumes a second instance's hours. Create it, explore for ~20 minutes, delete it the same day and you'll stay within pennies at worst.",
    links: [
      { name: "RDS Console — create database", url: "https://console.aws.amazon.com/rds/home#database:create" },
      { name: "RDS getting-started docs", url: "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_GettingStarted.html" },
    ],
    steps: [
      "Open the RDS Console link → Create database → Standard create → MySQL (or PostgreSQL).",
      "Templates: choose 'Free tier' first and note what it selects; then switch to 'Dev/Test' so you can enable Multi-AZ (Free tier template forces single-AZ).",
      "DB instance identifier: my-lab-db. Set a master username and a strong password you'll remember for 20 minutes.",
      "Instance class: db.t3.micro. Storage: 20 GB gp3, disable storage autoscaling to keep it simple.",
      "Availability: 'Create a standby instance' (Multi-AZ). Connectivity: default VPC, Public access = No (databases stay private — simulator rule!), create a new security group.",
      "Create the database. It takes ~10 minutes to become Available — use the time to read the 'Connectivity & security' tab and find the endpoint hostname. Note there's ONE endpoint even with a standby: failover just repoints that name.",
      "Once Available: select the DB → Actions → 'Reboot' and check 'Reboot with failover'. Watch the Events tab: RDS promotes the standby and the endpoint follows. That's Multi-AZ doing its job.",
    ],
    cleanup: [
      "RDS Console → select my-lab-db → Actions → Delete. Uncheck 'Create final snapshot', check the acknowledgement, type 'delete me', confirm. Deletion takes a few minutes — verify it's gone before closing the tab.",
    ],
    checks: [
      { q: "Your app is slow because of heavy read queries. Does Multi-AZ help?", options: ["Yes — reads split across both copies", "No — the standby serves no reads; you need read replicas", "Yes, if you reboot", "Only for MySQL"], answer: 1, why: "Multi-AZ standby = availability (failover), not performance. Read replicas = performance (read scaling), not automatic failover. Confusing these two is the classic RDS exam trap." },
      { q: "Why did we set Public access = No?", options: ["It costs extra", "Databases belong in private subnets, reachable only from inside the VPC", "RDS doesn't support public access", "It makes backups faster"], answer: 1, why: "Same rule as the simulator: nothing sensitive gets a public route. Apps inside the VPC connect privately; the internet never can." },
    ],
  },
  {
    id: "lab-cloudwatch",
    icon: "📟",
    title: "CloudWatch Alarm + SNS Alert",
    domain: "resilient",
    minutes: 20,
    goal: "Make AWS email you when something's wrong: a CloudWatch alarm watching CPU, delivered through SNS (Simple Notification Service). Monitoring and alerting questions appear in every domain.",
    prereq: "An AWS account and an email inbox you can check. Works best if you still have the EC2 instance from Lab 1; otherwise the alarm will sit in 'Insufficient data', which is also instructive.",
    cost: "Free Tier includes 10 alarms and 1,000 SNS email notifications/month. Effectively free; delete the alarm afterward anyway.",
    links: [
      { name: "CloudWatch Console — alarms", url: "https://console.aws.amazon.com/cloudwatch/home#alarmsV2:" },
      { name: "CloudWatch alarms docs", url: "https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/AlarmThatSendsEmail.html" },
    ],
    steps: [
      "Open the CloudWatch Console link → Create alarm → Select metric → EC2 → Per-Instance Metrics → pick CPUUtilization for your instance (or any metric if you have no instance).",
      "Statistic: Average. Period: 5 minutes. Threshold: Static, Greater than 80 (%).",
      "Notification: Create new SNS topic named my-alerts, add your email address as the endpoint.",
      "Name the alarm: High-CPU-Alarm. Create it.",
      "Check your inbox for 'AWS Notification - Subscription Confirmation' and click Confirm subscription — SNS will not send alerts until you confirm. (Forgetting this step is a real-world classic.)",
      "Optional, if your instance is running: connect to it and run 'yes > /dev/null &' a few times to spike CPU, then watch the alarm go to 'In alarm' state within ~10 minutes and check your email. Kill the load with 'killall yes'.",
    ],
    cleanup: [
      "CloudWatch → Alarms → select High-CPU-Alarm → Actions → Delete. Then SNS Console → Topics → my-alerts → Delete.",
    ],
    checks: [
      { q: "The alarm fired but no email arrived. Most likely cause?", options: ["CloudWatch is broken", "The SNS email subscription was never confirmed", "CPU was too high", "Alarms only work in us-east-1"], answer: 1, why: "Email endpoints must confirm their SNS subscription before messages flow. The exam tests this exact gotcha." },
      { q: "Which service records WHO made API calls in your account (auditing), vs CloudWatch which records metrics/logs?", options: ["CloudTrail", "Route 53", "Trusted Advisor", "Config"], answer: 0, why: "CloudTrail = audit trail of API activity (who did what). CloudWatch = metrics, logs, alarms (how systems behave). Keep them straight — they're paired in questions constantly." },
    ],
  },
];

export const SCENARIO_BY_ID = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
export const GUIDED_BY_ID = Object.fromEntries(GUIDED_LABS.map((l) => [l.id, l]));

// Total scored items in a scenario (for score validation/display).
export function scenarioTotal(s) {
  if (s.kind === "place") return s.palette.length;
  if (s.kind === "config") return s.options.length;
  return s.rounds.length;
}
