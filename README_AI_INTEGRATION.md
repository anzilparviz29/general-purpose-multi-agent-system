# MVP2 - AI-Powered Robotic Arm Management System

## Overview

This system integrates a multi-agent AI orchestrator into the robotic arm management platform. The AI monitors telemetry data, detects anomalies, consults SOP documents, and automatically adjusts servo motor speeds to prevent failures.

## Architecture

### Backend (NestJS + PostgreSQL)
- **Knowledge Base Module**: Manages SOP documents and desk procedures
- **Orchestrator Module**: Proxies requests to Python AI service
- **Servo Motor Module**: Extended with AI control fields
- **Telemetry Module**: Real-time sensor data collection

### AI Orchestrator (Python + Flask)
Located in `/orchestrator` directory:
- **SupervisorAgent**: Coordinates workflow and prioritizes actions
- **TelemetryMonitorAgent**: Analyzes sensor data for anomalies
- **SOPResearcherAgent**: Searches knowledge base for relevant procedures
- **SpeedControllerAgent**: Calculates and applies speed adjustments

### Frontend (Next.js + shadcn/ui)
- **Admin Panel**: Knowledge base management, settings, AI configuration
- **Observability Dashboard**: Real-time agent activity monitoring
- **Digital Twin**: Enhanced with AI control indicators

## Database Schema Updates

### New Tables

#### `SpeedAdjustmentLog`
Tracks all AI-driven speed adjustments:
```sql
- previousSpeed, newSpeed, speedChange
- anomalyType, anomalySeverity
- adjustmentReason, agentName, confidenceScore
- sopReference, sopSection
- wasEffective, anomalyResolved
```

#### `KnowledgeBase`
Stores SOP documents and procedures:
```sql
- title, content, documentType (SOP, DESK_PROCEDURE, etc.)
- category, tags, author, version, status
- isIndexed, lastIndexedAt (for semantic search)
```

#### `AIAgentRun`
Tracks orchestrator executions:
```sql
- clientRunId, question, context
- status, currentAgent, totalSteps
- finalAnswer, agentOutputs
- durationMs, errorMessage
```

#### `Settings`
Application configuration:
```sql
- key, value (JSON), category
- isSecret, description
```

### Updated Tables

#### `ServoMotor` (New Fields)
```sql
-- AI Control
aiControlEnabled BOOLEAN
currentSpeed INT
targetSpeed INT
speedAdjustmentReason TEXT
lastSpeedAdjustment TIMESTAMP

-- Anomaly Detection
anomalyDetected BOOLEAN
anomalyType TEXT
anomalySeverity TEXT (LOW|MEDIUM|HIGH|CRITICAL)
lastAnomalyDetection TIMESTAMP
```

## Setup Instructions

### 1. Database Migration

```bash
cd backend
npx prisma migrate dev --name add_ai_control_and_knowledge_base
npx prisma generate
```

### 2. Python Orchestrator Setup

```bash
cd orchestrator

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy and configure environment
cp .env.example .env
# Edit .env with your:
# - DATABASE_URL (PostgreSQL connection string)
# - OPENAI_API_KEY
# - BACKEND_API_URL (default: http://localhost:3000)

# Run orchestrator service
python orchestrator.py
```

The orchestrator will start on `http://localhost:8009`

### 3. Backend Configuration

Update `backend/.env`:
```env
# Add orchestrator connection
ORCHESTRATOR_HOST=localhost
ORCHESTRATOR_PORT=8009
```

### 4. Frontend Configuration

Update `frontend/.env.local`:
```env
# Ensure backend API is configured
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### 5. Start Services

```bash
# Terminal 1: Backend
cd backend
npm run start:dev

# Terminal 2: Orchestrator
cd orchestrator
python orchestrator.py

# Terminal 3: Frontend
cd frontend
npm run dev
```

## Usage

### Enable AI Control on Servo Motor

1. Navigate to servo motor details page
2. Edit servo motor settings
3. Enable "AI Control" checkbox
4. Save changes

### Monitor Telemetry with AI

The AI system automatically:
1. **Monitors** telemetry data every 60 seconds (configurable)
2. **Detects** anomalies in temperature, vibration, power
3. **Searches** knowledge base for relevant SOPs
4. **Adjusts** speed if anomaly severity warrants action
5. **Logs** all decisions and outcomes

### Manual AI Query

Use the orchestrator endpoint:
```bash
POST http://localhost:3000/orchestrator/run
{
  "question": "Monitor telemetry for servo motor and adjust speed if needed",
  "servo_motor_id": "servo_motor_id_here",
  "run_id": "optional_unique_id"
}
```

### View AI Activity

1. Navigate to `/dashboard/admin/orchestrator`
2. View recent agent runs
3. See detailed event logs
4. Monitor anomaly detections
5. Review speed adjustments

## API Endpoints

### Knowledge Base
```
GET    /knowledge-base                 # List all documents
GET    /knowledge-base/:id             # Get document by ID
POST   /knowledge-base                 # Create document
PATCH  /knowledge-base/:id             # Update document
DELETE /knowledge-base/:id             # Delete document
GET    /knowledge-base/search?q=...    # Search documents
GET    /knowledge-base/categories      # Get categories
POST   /knowledge-base/:id/index       # Mark as indexed
```

### Orchestrator
```
POST   /orchestrator/run               # Run AI agents
GET    /orchestrator/status/:runId     # Get run status
GET    /orchestrator/health            # Health check
```

## Knowledge Base Management

### Adding SOP Documents

1. Navigate to `/dashboard/admin/knowledge`
2. Click "Add New Document"
3. Fill in:
   - Title
   - Content (markdown supported)
   - Document Type (SOP, DESK_PROCEDURE, etc.)
   - Category (Safety, Maintenance, Operation)
   - Tags (comma-separated)
4. Set status to APPROVED for AI to use it
5. Document will be searchable by AI agents

### Document Types
- **SOP**: Standard Operating Procedure
- **DESK_PROCEDURE**: Desk reference/manual
- **TROUBLESHOOTING**: Problem-solving guides
- **SAFETY**: Safety documentation
- **TECHNICAL_SPEC**: Technical specifications
- **TRAINING**: Training materials
- **POLICY**: Company policies
- **OTHER**: Miscellaneous

## AI Agent Workflow

### 1. Telemetry Monitoring
- Fetches last 50 readings from database
- Calculates averages and trends
- Compares against thresholds:
  - Temperature: Normal 20-60°C, Critical >80°C
  - Vibration: Normal <2 mm/s, Critical >5 mm/s
  - Power: Detects unusual spikes

### 2. Anomaly Detection
Returns JSON:
```json
{
  "anomaly_detected": true,
  "anomaly_type": "temperature|vibration|power|multiple",
  "severity": "LOW|MEDIUM|HIGH|CRITICAL",
  "recommended_speed_adjustment": "decrease|increase|stop|none",
  "speed_change_percentage": -20
}
```

### 3. SOP Research
- Searches knowledge base using anomaly type
- Retrieves top 5 relevant documents
- Extracts procedures and recommendations
- Cites specific sections

### 4. Speed Control
- Validates motor specifications
- Respects min/max speed limits
- Applies adjustment if AI control enabled
- Logs action with confidence score
- Records telemetry snapshot

## Configuration

### Telemetry Thresholds
In `orchestrator/.env`:
```env
MIN_SERVO_SPEED_RPM=100
MAX_SERVO_SPEED_RPM=3000
DEFAULT_SERVO_SPEED_RPM=1500
TELEMETRY_CHECK_INTERVAL_SECONDS=60
ANOMALY_DETECTION_ENABLED=true
```

### LLM Configuration
```env
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4-turbo-preview
# Or use Anthropic
ANTHROPIC_API_KEY=your_key_here
```

## Frontend Pages to Build

### Admin Knowledge Base Page
Location: `/frontend/app/dashboard/admin/knowledge/page.tsx`

Features needed:
- Document list with filters (type, category, status)
- Search functionality
- Create/Edit/Delete documents
- Markdown editor
- Category management
- Status workflow (Draft → Review → Approved)

### Orchestrator Dashboard
Location: `/frontend/app/dashboard/admin/orchestrator/page.tsx`

Features needed:
- Recent agent runs table
- Run details modal with event timeline
- Manual test interface
- Health status indicator
- Agent performance metrics

### Settings Page
Location: `/frontend/app/dashboard/admin/settings/page.tsx`

Features needed:
- Environment variable management
- LLM configuration
- Telemetry thresholds
- System preferences
- Secret management

### AI Activity on Servo Motor Page
Update: `/frontend/app/dashboard/robotic-arms/[id]/servo/[servoId]/page.tsx`

Add section showing:
- AI control status (enabled/disabled toggle)
- Recent speed adjustments
- Current anomaly status
- Last AI check timestamp
- Speed adjustment history table

## Security Considerations

1. **AI Control Safety**
   - Requires explicit enable flag on servo motor
   - Respects hard speed limits
   - Logs all actions for audit trail
   - Confidence scores for transparency

2. **Knowledge Base Access**
   - Role-based access control
   - Public/private document flags
   - Approval workflow for SOPs

3. **API Authentication**
   - Backend validates orchestrator requests
   - Admin endpoints require authorization
   - Secrets stored securely in settings table

## Monitoring & Observability

### Speed Adjustment Logs
Query recent adjustments:
```sql
SELECT sal."appliedAt", sal."previousSpeed", sal."newSpeed", 
       sal."anomalyType", sal."anomalySeverity", sal."adjustmentReason",
       sm."motorName", sm."jointPosition"
FROM "SpeedAdjustmentLog" sal
JOIN "ServoMotor" sm ON sm.id = sal."servoMotorId"
ORDER BY sal."appliedAt" DESC
LIMIT 50;
```

### Anomaly Detection Rate
```sql
SELECT 
  DATE(sal."appliedAt") as date,
  sal."anomalySeverity",
  COUNT(*) as count
FROM "SpeedAdjustmentLog" sal
WHERE sal."appliedAt" > NOW() - INTERVAL '30 days'
GROUP BY DATE(sal."appliedAt"), sal."anomalySeverity"
ORDER BY date DESC;
```

### Agent Performance
```sql
SELECT 
  status,
  AVG("durationMs") as avg_duration_ms,
  COUNT(*) as total_runs,
  SUM(CASE WHEN "errorOccurred" THEN 1 ELSE 0 END) as error_count
FROM "AIAgentRun"
WHERE "startedAt" > NOW() - INTERVAL '7 days'
GROUP BY status;
```

## Next Steps

### Immediate (Complete Setup)
1. ✅ Run database migration
2. ✅ Start orchestrator service
3. ✅ Test orchestrator health endpoint
4. ✅ Enable AI control on a test servo motor
5. ✅ Add sample SOP document to knowledge base
6. ✅ Trigger manual telemetry check

### Short Term (UI Development)
1. Build knowledge base management UI
2. Create orchestrator dashboard
3. Add settings management page
4. Enhance servo motor page with AI status
5. Add speed adjustment history view

### Medium Term (Enhancements)
1. Implement semantic search for knowledge base (FAISS)
2. Add real-time event streaming (WebSocket)
3. Create mobile-responsive admin panel
4. Add email/Slack notifications for critical anomalies
5. Implement approval workflow for speed adjustments

### Long Term (Advanced Features)
1. Predictive maintenance using historical patterns
2. Multi-robot coordination
3. A/B testing for AI parameters
4. Reinforcement learning for speed optimization
5. Integration with ServiceNow for incident management

## Troubleshooting

### Orchestrator Won't Start
- Check DATABASE_URL is correct
- Verify PostgreSQL is running
- Ensure OpenAI API key is valid
- Check port 8009 is not in use

### Speed Adjustment Not Applied
- Verify `aiControlEnabled` is `true` on servo motor
- Check speed is within min/max limits
- Review orchestrator logs for errors
- Confirm database connection from Python

### Knowledge Base Search Returns Nothing
- Ensure documents have status = 'APPROVED'
- Check search terms match content
- Verify database has documents
- Test with simple keywords first

## Support & Documentation

- **API Docs**: http://localhost:3000/api-docs (when implemented)
- **Orchestrator Health**: http://localhost:8009/health
- **Database Schema**: See `backend/prisma/schema.prisma`
- **Agent Code**: See `orchestrator/orchestrator.py`

## License

Internal Use Only - Proprietary
