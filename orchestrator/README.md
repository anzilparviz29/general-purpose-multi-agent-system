# AI Orchestrator Service

Multi-agent system for robotic arm telemetry monitoring and autonomous speed control.

## Architecture

### Agents

1. **SupervisorAgent**
   - Coordinates overall workflow
   - Assesses severity and priority
   - Determines which agents to involve

2. **TelemetryMonitorAgent**
   - Analyzes sensor readings (temperature, vibration, power)
   - Detects anomalies using threshold-based rules
   - Calculates statistics and trends
   - Recommends speed adjustments

3. **SOPResearcherAgent**
   - Searches knowledge base for relevant procedures
   - Extracts guidance for specific issues
   - Cites specific SOP sections
   - Provides safety precautions

4. **SpeedControllerAgent**
   - Calculates optimal speed adjustments
   - Validates against motor specifications
   - Updates database with new speed
   - Logs all adjustments with reasoning

## Workflow

```
User/Automation
      ↓
  Supervisor → Assess request → Determine workflow
      ↓
TelemetryMonitor → Analyze readings → Detect anomaly
      ↓
 SOPResearcher → Search knowledge → Extract procedures
      ↓
SpeedController → Calculate adjustment → Apply & log
      ↓
   Response → Events + Final answer
```

## Configuration

### Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@host:port/db

# LLM
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4-turbo-preview

# Service
ORCHESTRATOR_PORT=8009
ORCHESTRATOR_HOST=0.0.0.0
BACKEND_API_URL=http://localhost:3000

# Monitoring
TELEMETRY_CHECK_INTERVAL_SECONDS=60
ANOMALY_DETECTION_ENABLED=true

# Speed Limits
MIN_SERVO_SPEED_RPM=100
MAX_SERVO_SPEED_RPM=3000
DEFAULT_SERVO_SPEED_RPM=1500
```

## API Endpoints

### POST /run
Run the orchestrator with a question.

**Request:**
```json
{
  "question": "Monitor telemetry and adjust speed if needed",
  "servo_motor_id": "clx123...",
  "run_id": "run_1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "run_id": "run_1234567890",
  "answer": "🚨 HIGH severity temperature anomaly detected...",
  "events": [
    {
      "timestamp": "2024-12-08T10:30:00Z",
      "agent": "Supervisor",
      "type": "agent_started",
      "data": {}
    }
  ],
  "agent_states": {
    "Supervisor": {
      "status": "completed",
      "output": "..."
    }
  },
  "anomaly_detected": true,
  "speed_adjusted": true
}
```

### GET /status/:runId
Get status of a specific run.

**Response:**
```json
{
  "id": "uuid",
  "clientRunId": "run_1234567890",
  "question": "...",
  "status": "COMPLETED",
  "finalAnswer": "...",
  "startedAt": "2024-12-08T10:30:00Z",
  "completedAt": "2024-12-08T10:30:15Z"
}
```

### GET /health
Health check endpoint.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-12-08T10:30:00Z"
}
```

## Usage Examples

### Monitor Servo Motor
```bash
curl -X POST http://localhost:8009/run \
  -H "Content-Type: application/json" \
  -d '{
    "question": "Monitor servo motor telemetry and adjust speed if anomaly detected",
    "servo_motor_id": "clx123abc",
    "run_id": "manual_check_001"
  }'
```

### Check Run Status
```bash
curl http://localhost:8009/status/manual_check_001
```

### Health Check
```bash
curl http://localhost:8009/health
```

## Database Integration

The orchestrator directly queries PostgreSQL for:
- Telemetry data retrieval
- Servo motor specifications
- Knowledge base (SOP) search
- Speed adjustment logging
- Agent run tracking

### Key Tables

- `TelemetryData`: Sensor readings
- `ServoMotor`: Motor specs and AI control flags
- `KnowledgeBase`: SOP documents
- `SpeedAdjustmentLog`: Adjustment history
- `AIAgentRun`: Execution tracking

## Anomaly Detection

### Temperature
- Normal: 20-60°C
- Concerning: >70°C
- Critical: >80°C

### Vibration
- Normal: <2 mm/s
- Concerning: >3 mm/s
- Critical: >5 mm/s

### Power
- Monitors for unusual spikes
- Compares against historical average
- Detects sustained high consumption

### Speed Adjustment Logic

```python
if severity == "CRITICAL":
    reduce_speed_by = 30%
elif severity == "HIGH":
    reduce_speed_by = 20%
elif severity == "MEDIUM":
    reduce_speed_by = 10%
else:
    no_adjustment_needed
```

## Logging

All actions are logged to:
- Console (stdout)
- Database (`SpeedAdjustmentLog` table)
- Agent run events

Each log includes:
- Timestamp
- Agent name
- Action taken
- Reasoning
- Confidence score
- Telemetry snapshot

## Error Handling

- LLM call failures: Retry with exponential backoff
- Database errors: Logged and returned to caller
- Agent failures: Captured in agent state
- Partial completions: Return events for completed agents

## Security

- No authentication required (internal service)
- Database credentials from environment
- AI control requires explicit enable flag
- Speed adjustments respect hard limits
- All actions logged for audit

## Development

### Run Locally
```bash
source venv/bin/activate
python orchestrator.py
```

### Run with Debug
```bash
FLASK_DEBUG=1 python orchestrator.py
```

### Run Tests
```bash
pytest tests/
```

## Deployment

### Docker
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "orchestrator.py"]
```

### Environment
Production should set:
- `FLASK_DEBUG=0`
- Proper `DATABASE_URL` with SSL
- API keys via secrets manager
- Health check endpoint monitoring

## Monitoring

Track these metrics:
- Agent run success rate
- Average response time
- Anomaly detection rate
- Speed adjustment frequency
- LLM token usage
- Database query performance

## Future Enhancements

1. **Semantic Search**: Add FAISS for better SOP matching
2. **Real-time Events**: WebSocket for live updates
3. **Reinforcement Learning**: Learn optimal adjustments
4. **Multi-robot**: Coordinate multiple arms
5. **Predictive**: Forecast failures before they occur
