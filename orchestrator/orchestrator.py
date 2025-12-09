"""
Multi-Agent Orchestrator for Robotic Arm Management
Adapted from MVP1 for MVP2 with PostgreSQL and telemetry anomaly detection
"""

import os
import json
import time
from datetime import datetime
from typing import Dict, List, Optional, Any
from dataclasses import dataclass, field
from enum import Enum

from flask import Flask, request, jsonify
from flask_cors import CORS
import psycopg2
from psycopg2.extras import RealDictCursor
from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Initialize OpenAI client
openai_client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# Database configuration
DATABASE_URL = os.getenv("DATABASE_URL")


class AgentRole(Enum):
    """Agent roles in the orchestration system"""
    SUPERVISOR = "supervisor"
    TELEMETRY_MONITOR = "telemetry_monitor"
    SOP_RESEARCHER = "sop_researcher"
    SPEED_CONTROLLER = "speed_controller"
    MAINTENANCE_ADVISOR = "maintenance_advisor"


@dataclass
class AgentState:
    """State of an agent during execution"""
    name: str
    role: AgentRole
    status: str = "idle"  # idle, running, completed, failed
    output: Optional[str] = None
    error: Optional[str] = None
    started_at: Optional[float] = None
    completed_at: Optional[float] = None


@dataclass
class OrchestratorContext:
    """Shared context across all agents"""
    run_id: str
    question: str
    servo_motor_id: Optional[str] = None
    robotic_arm_id: Optional[str] = None
    telemetry_data: Optional[Dict] = None
    anomaly_detected: bool = False
    anomaly_details: Optional[Dict] = None
    sop_context: Optional[str] = None
    recommended_action: Optional[str] = None
    speed_adjustment: Optional[Dict] = None
    events: List[Dict] = field(default_factory=list)
    agent_states: Dict[str, AgentState] = field(default_factory=dict)


class DatabaseClient:
    """PostgreSQL database client"""
    
    def __init__(self, connection_string: str):
        self.connection_string = connection_string
    
    def get_connection(self):
        """Get database connection"""
        return psycopg2.connect(self.connection_string)
    
    def execute_query(self, query: str, params: tuple = None) -> List[Dict]:
        """Execute SELECT query and return results"""
        with self.get_connection() as conn:
            with conn.cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute(query, params)
                return [dict(row) for row in cursor.fetchall()]
    
    def execute_update(self, query: str, params: tuple = None) -> int:
        """Execute UPDATE/INSERT query and return affected rows"""
        with self.get_connection() as conn:
            with conn.cursor() as cursor:
                cursor.execute(query, params)
                conn.commit()
                return cursor.rowcount


class Agent:
    """Base agent class"""
    
    def __init__(self, name: str, role: AgentRole, system_prompt: str):
        self.name = name
        self.role = role
        self.system_prompt = system_prompt
        self.db_client = DatabaseClient(DATABASE_URL)
    
    def emit_event(self, context: OrchestratorContext, event_type: str, data: Dict):
        """Emit an event to the context"""
        event = {
            "timestamp": datetime.utcnow().isoformat(),
            "agent": self.name,
            "type": event_type,
            "data": data
        }
        context.events.append(event)
    
    def call_llm(self, messages: List[Dict], temperature: float = 0.7) -> str:
        """Call OpenAI API"""
        try:
            response = openai_client.chat.completions.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4-turbo-preview"),
                messages=messages,
                temperature=temperature
            )
            return response.choices[0].message.content
        except Exception as e:
            raise Exception(f"LLM call failed: {str(e)}")
    
    def act(self, context: OrchestratorContext) -> str:
        """Execute agent action - to be overridden by subclasses"""
        raise NotImplementedError


class SupervisorAgent(Agent):
    """Supervisor agent that coordinates the workflow"""
    
    def __init__(self):
        system_prompt = """You are the Supervisor agent for a robotic arm management system.
Your role is to analyze incoming requests and determine the appropriate workflow.

When you receive a telemetry anomaly alert, you should:
1. Assess the severity of the anomaly
2. Determine if immediate speed adjustment is needed
3. Decide if SOP consultation is required
4. Coordinate with other agents

Respond in JSON format with your analysis and recommended next steps."""
        super().__init__("Supervisor", AgentRole.SUPERVISOR, system_prompt)
    
    def act(self, context: OrchestratorContext) -> str:
        """Analyze the request and determine workflow"""
        state = AgentState(self.name, self.role, "running", started_at=time.time())
        context.agent_states[self.name] = state
        
        self.emit_event(context, "agent_started", {"agent": self.name})
        
        try:
            messages = [
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": f"""
                Analyze this request:
                Question: {context.question}
                Servo Motor ID: {context.servo_motor_id or 'Not specified'}
                Telemetry Data: {json.dumps(context.telemetry_data) if context.telemetry_data else 'Not provided'}
                
                Determine:
                1. Is this a telemetry anomaly that requires action?
                2. What is the severity level?
                3. Which agents should be involved?
                4. What is the priority?
                """}
            ]
            
            response = self.call_llm(messages, temperature=0.3)
            
            state.output = response
            state.status = "completed"
            state.completed_at = time.time()
            
            self.emit_event(context, "agent_completed", {
                "agent": self.name,
                "output": response
            })
            
            return response
            
        except Exception as e:
            state.status = "failed"
            state.error = str(e)
            state.completed_at = time.time()
            self.emit_event(context, "agent_failed", {
                "agent": self.name,
                "error": str(e)
            })
            raise


class TelemetryMonitorAgent(Agent):
    """Agent that monitors telemetry data for anomalies"""
    
    def __init__(self):
        system_prompt = """You are the Telemetry Monitor agent for robotic arm servo motors.
Your role is to analyze sensor readings and detect anomalies that could indicate problems.

Analyze:
- Temperature: Normal range 20-60°C, concerning >70°C, critical >80°C
- Vibration: Normal <2 mm/s, concerning >3 mm/s, critical >5 mm/s
- Power: Monitor for unusual spikes or sustained high consumption
- Speed: Check if speed is appropriate for current conditions

Respond in JSON format with:
{
  "anomaly_detected": boolean,
  "anomaly_type": "temperature|vibration|power|speed|multiple",
  "severity": "LOW|MEDIUM|HIGH|CRITICAL",
  "details": "description",
  "recommended_speed_adjustment": "increase|decrease|stop|none",
  "speed_change_percentage": number
}"""
        super().__init__("TelemetryMonitor", AgentRole.TELEMETRY_MONITOR, system_prompt)
    
    def get_recent_telemetry(self, servo_motor_id: str, limit: int = 50) -> List[Dict]:
        """Fetch recent telemetry data from database"""
        query = """
            SELECT speed, vibration, temperature, current, voltage, power, timestamp
            FROM "TelemetryData"
            WHERE "servoMotorId" = %s
            ORDER BY timestamp DESC
            LIMIT %s
        """
        return self.db_client.execute_query(query, (servo_motor_id, limit))
    
    def act(self, context: OrchestratorContext) -> str:
        """Analyze telemetry data for anomalies"""
        state = AgentState(self.name, self.role, "running", started_at=time.time())
        context.agent_states[self.name] = state
        
        self.emit_event(context, "agent_started", {"agent": self.name})
        
        try:
            if not context.servo_motor_id:
                raise ValueError("Servo motor ID is required for telemetry monitoring")
            
            # Fetch recent telemetry
            telemetry_data = self.get_recent_telemetry(context.servo_motor_id)
            
            if not telemetry_data:
                raise ValueError(f"No telemetry data found for servo motor {context.servo_motor_id}")
            
            # Get latest reading
            latest = telemetry_data[0]
            
            # Calculate statistics
            avg_temp = sum(t['temperature'] for t in telemetry_data) / len(telemetry_data)
            avg_vibration = sum(t['vibration'] for t in telemetry_data) / len(telemetry_data)
            avg_power = sum(t['power'] for t in telemetry_data) / len(telemetry_data)
            
            messages = [
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": f"""
                Analyze this telemetry data:
                
                Latest Reading:
                - Temperature: {latest['temperature']}°C
                - Vibration: {latest['vibration']} mm/s
                - Power: {latest['power']} W
                - Speed: {latest['speed']} RPM
                - Voltage: {latest['voltage']} V
                - Current: {latest['current']} A
                
                Recent Averages (last {len(telemetry_data)} readings):
                - Avg Temperature: {avg_temp:.2f}°C
                - Avg Vibration: {avg_vibration:.2f} mm/s
                - Avg Power: {avg_power:.2f} W
                
                Detect any anomalies and recommend speed adjustments if needed.
                """}
            ]
            
            response = self.call_llm(messages, temperature=0.2)
            
            # Parse response
            try:
                anomaly_result = json.loads(response)
                context.anomaly_detected = anomaly_result.get("anomaly_detected", False)
                context.anomaly_details = anomaly_result
                context.telemetry_data = latest
            except json.JSONDecodeError:
                # If not JSON, treat as text response
                context.anomaly_details = {"raw_response": response}
            
            state.output = response
            state.status = "completed"
            state.completed_at = time.time()
            
            self.emit_event(context, "agent_completed", {
                "agent": self.name,
                "output": response,
                "anomaly_detected": context.anomaly_detected
            })
            
            return response
            
        except Exception as e:
            state.status = "failed"
            state.error = str(e)
            state.completed_at = time.time()
            self.emit_event(context, "agent_failed", {
                "agent": self.name,
                "error": str(e)
            })
            raise


class SOPResearcherAgent(Agent):
    """Agent that searches SOP and desk procedures"""
    
    def __init__(self):
        system_prompt = """You are the SOP Researcher agent.
Your role is to search through Standard Operating Procedures and desk procedures 
to find relevant guidance for handling equipment issues.

Analyze the provided SOP documents and extract:
1. Recommended procedures for the specific issue
2. Safety precautions
3. Step-by-step instructions
4. Expected outcomes

Be precise and cite specific sections from the SOPs."""
        super().__init__("SOPResearcher", AgentRole.SOP_RESEARCHER, system_prompt)
    
    def search_knowledge_base(self, query: str) -> List[Dict]:
        """Search knowledge base for relevant SOPs"""
        # Simple keyword search - in production, use semantic search
        search_query = """
            SELECT id, title, content, "documentType", category
            FROM "KnowledgeBase"
            WHERE status = 'APPROVED'
            AND (
                title ILIKE %s OR 
                content ILIKE %s OR
                tags ILIKE %s
            )
            ORDER BY "updatedAt" DESC
            LIMIT 5
        """
        search_term = f"%{query}%"
        return self.db_client.execute_query(search_query, (search_term, search_term, search_term))
    
    def act(self, context: OrchestratorContext) -> str:
        """Search SOPs for relevant procedures"""
        state = AgentState(self.name, self.role, "running", started_at=time.time())
        context.agent_states[self.name] = state
        
        self.emit_event(context, "agent_started", {"agent": self.name})
        
        try:
            # Build search query from context
            search_terms = []
            if context.anomaly_details:
                anomaly_type = context.anomaly_details.get("anomaly_type", "")
                search_terms.append(anomaly_type)
            search_terms.extend(["servo motor", "speed adjustment", "troubleshooting"])
            
            query = " ".join(search_terms)
            
            # Search knowledge base
            sop_results = self.search_knowledge_base(query)
            
            if not sop_results:
                response = "No relevant SOP documents found. Proceeding with general best practices."
                context.sop_context = response
            else:
                # Prepare SOP context for LLM
                sop_context = "\n\n".join([
                    f"--- {sop['title']} ({sop['documentType']}) ---\n{sop['content'][:1000]}"
                    for sop in sop_results
                ])
                
                messages = [
                    {"role": "system", "content": self.system_prompt},
                    {"role": "user", "content": f"""
                    Anomaly Details:
                    {json.dumps(context.anomaly_details, indent=2)}
                    
                    Available SOP Documents:
                    {sop_context}
                    
                    Extract the most relevant procedures and recommendations for addressing this issue.
                    """}
                ]
                
                response = self.call_llm(messages, temperature=0.3)
                context.sop_context = response
            
            state.output = response
            state.status = "completed"
            state.completed_at = time.time()
            
            self.emit_event(context, "agent_completed", {
                "agent": self.name,
                "output": response,
                "sops_found": len(sop_results)
            })
            
            return response
            
        except Exception as e:
            state.status = "failed"
            state.error = str(e)
            state.completed_at = time.time()
            self.emit_event(context, "agent_failed", {
                "agent": self.name,
                "error": str(e)
            })
            raise


class SpeedControllerAgent(Agent):
    """Agent that adjusts servo motor speed"""
    
    def __init__(self):
        system_prompt = """You are the Speed Controller agent.
Your role is to calculate and apply appropriate speed adjustments to servo motors 
based on telemetry anomalies and SOP guidance.

Consider:
1. Severity of the anomaly
2. Current motor specifications and limits
3. SOP recommendations
4. Safety constraints

Respond in JSON format with:
{
  "action": "adjust_speed|stop_motor|no_action",
  "new_speed_rpm": number,
  "reason": "detailed explanation",
  "confidence": number (0-1),
  "requires_maintenance": boolean
}"""
        super().__init__("SpeedController", AgentRole.SPEED_CONTROLLER, system_prompt)
    
    def get_servo_motor_details(self, servo_motor_id: str) -> Dict:
        """Get servo motor specifications"""
        query = """
            SELECT id, "motorId", "motorName", "jointPosition", "maxSpeed", 
                   "currentSpeed", "aiControlEnabled", "criticalityLevel"
            FROM "ServoMotor"
            WHERE id = %s
        """
        results = self.db_client.execute_query(query, (servo_motor_id,))
        return results[0] if results else None
    
    def update_servo_speed(self, servo_motor_id: str, new_speed: int, reason: str) -> bool:
        """Update servo motor speed in database"""
        update_query = """
            UPDATE "ServoMotor"
            SET "targetSpeed" = %s,
                "speedAdjustmentReason" = %s,
                "lastSpeedAdjustment" = NOW(),
                "anomalyDetected" = true,
                "updatedAt" = NOW()
            WHERE id = %s AND "aiControlEnabled" = true
        """
        rows_affected = self.db_client.execute_update(update_query, (new_speed, reason, servo_motor_id))
        return rows_affected > 0
    
    def log_speed_adjustment(self, servo_motor_id: str, adjustment_data: Dict):
        """Log speed adjustment to database"""
        insert_query = """
            INSERT INTO "SpeedAdjustmentLog" (
                id, "servoMotorId", "previousSpeed", "newSpeed", "speedChange",
                "anomalyType", "anomalySeverity", "telemetrySnapshot",
                "adjustmentReason", "agentName", "confidenceScore",
                "appliedAt", "createdAt"
            ) VALUES (
                gen_random_uuid(), %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW()
            )
        """
        params = (
            servo_motor_id,
            adjustment_data['previous_speed'],
            adjustment_data['new_speed'],
            adjustment_data['speed_change'],
            adjustment_data['anomaly_type'],
            adjustment_data['anomaly_severity'],
            json.dumps(adjustment_data['telemetry_snapshot']),
            adjustment_data['reason'],
            self.name,
            adjustment_data['confidence']
        )
        self.db_client.execute_update(insert_query, params)
    
    def act(self, context: OrchestratorContext) -> str:
        """Calculate and apply speed adjustment"""
        state = AgentState(self.name, self.role, "running", started_at=time.time())
        context.agent_states[self.name] = state
        
        self.emit_event(context, "agent_started", {"agent": self.name})
        
        try:
            if not context.servo_motor_id:
                raise ValueError("Servo motor ID is required for speed control")
            
            # Get servo motor details
            servo_motor = self.get_servo_motor_details(context.servo_motor_id)
            
            if not servo_motor:
                raise ValueError(f"Servo motor {context.servo_motor_id} not found")
            
            if not servo_motor.get('aicontrolenabled'):
                raise ValueError("AI control is not enabled for this servo motor")
            
            messages = [
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": f"""
                Servo Motor Details:
                - Motor ID: {servo_motor['motorId']}
                - Joint Position: {servo_motor['jointPosition']}
                - Max Speed: {servo_motor['maxSpeed']} RPM
                - Current Speed: {servo_motor.get('currentSpeed', 'Unknown')} RPM
                - Criticality: {servo_motor.get('criticalityLevel', 'MEDIUM')}
                
                Anomaly Details:
                {json.dumps(context.anomaly_details, indent=2)}
                
                SOP Guidance:
                {context.sop_context or 'No SOP guidance available'}
                
                Current Telemetry:
                {json.dumps(context.telemetry_data, indent=2) if context.telemetry_data else 'Not available'}
                
                Determine the appropriate speed adjustment action.
                """}
            ]
            
            response = self.call_llm(messages, temperature=0.2)
            
            # Parse response
            try:
                action_result = json.loads(response)
                
                if action_result['action'] == 'adjust_speed':
                    new_speed = action_result['new_speed_rpm']
                    reason = action_result['reason']
                    
                    # Validate speed is within limits
                    max_speed = servo_motor.get('maxSpeed') or int(os.getenv('MAX_SERVO_SPEED_RPM', 3000))
                    min_speed = int(os.getenv('MIN_SERVO_SPEED_RPM', 100))
                    
                    if new_speed > max_speed:
                        new_speed = max_speed
                    if new_speed < min_speed:
                        new_speed = min_speed
                    
                    # Update servo motor
                    success = self.update_servo_speed(context.servo_motor_id, new_speed, reason)
                    
                    if success:
                        # Log adjustment
                        adjustment_log = {
                            'previous_speed': servo_motor.get('currentSpeed', 0),
                            'new_speed': new_speed,
                            'speed_change': new_speed - servo_motor.get('currentSpeed', 0),
                            'anomaly_type': context.anomaly_details.get('anomaly_type', 'unknown'),
                            'anomaly_severity': context.anomaly_details.get('severity', 'MEDIUM'),
                            'telemetry_snapshot': context.telemetry_data or {},
                            'reason': reason,
                            'confidence': action_result.get('confidence', 0.8)
                        }
                        self.log_speed_adjustment(context.servo_motor_id, adjustment_log)
                        
                        context.speed_adjustment = {
                            'applied': True,
                            'new_speed': new_speed,
                            'reason': reason
                        }
                        
                        response = f"Speed adjusted to {new_speed} RPM. {reason}"
                    else:
                        response = "Failed to apply speed adjustment (AI control may not be enabled)"
                        context.speed_adjustment = {'applied': False, 'reason': response}
                
                elif action_result['action'] == 'no_action':
                    context.speed_adjustment = {'applied': False, 'reason': action_result['reason']}
                
            except (json.JSONDecodeError, KeyError) as e:
                # If parsing fails, treat as no action
                context.speed_adjustment = {'applied': False, 'reason': 'Unable to parse action'}
            
            state.output = response
            state.status = "completed"
            state.completed_at = time.time()
            
            self.emit_event(context, "agent_completed", {
                "agent": self.name,
                "output": response,
                "speed_adjusted": context.speed_adjustment.get('applied', False)
            })
            
            return response
            
        except Exception as e:
            state.status = "failed"
            state.error = str(e)
            state.completed_at = time.time()
            self.emit_event(context, "agent_failed", {
                "agent": self.name,
                "error": str(e)
            })
            raise


class Orchestrator:
    """Main orchestrator that coordinates agents"""
    
    def __init__(self):
        self.agents = {
            AgentRole.SUPERVISOR: SupervisorAgent(),
            AgentRole.TELEMETRY_MONITOR: TelemetryMonitorAgent(),
            AgentRole.SOP_RESEARCHER: SOPResearcherAgent(),
            AgentRole.SPEED_CONTROLLER: SpeedControllerAgent()
        }
        self.db_client = DatabaseClient(DATABASE_URL)
    
    def create_agent_run(self, question: str, context: OrchestratorContext) -> str:
        """Create AI agent run record in database"""
        insert_query = """
            INSERT INTO "AIAgentRun" (
                id, "clientRunId", question, status, "startedAt", "createdAt"
            ) VALUES (
                gen_random_uuid(), %s, %s, 'RUNNING', NOW(), NOW()
            )
            RETURNING id
        """
        try:
            results = self.db_client.execute_query(insert_query, (context.run_id, question))
            return results[0]['id'] if results else None
        except Exception as e:
            print(f"Failed to create agent run record: {e}")
            return None
    
    def update_agent_run(self, run_id: str, status: str, final_answer: str = None, error: str = None):
        """Update AI agent run record"""
        update_query = """
            UPDATE "AIAgentRun"
            SET status = %s,
                "finalAnswer" = %s,
                "errorMessage" = %s,
                "errorOccurred" = %s,
                "completedAt" = NOW(),
                "durationMs" = EXTRACT(EPOCH FROM (NOW() - "startedAt")) * 1000
            WHERE "clientRunId" = %s
        """
        try:
            self.db_client.execute_update(
                update_query,
                (status, final_answer, error, error is not None, run_id)
            )
        except Exception as e:
            print(f"Failed to update agent run: {e}")
    
    def run(self, question: str, servo_motor_id: str = None, run_id: str = None) -> Dict:
        """Execute the orchestrator workflow"""
        # Create context
        if not run_id:
            run_id = f"run_{int(time.time() * 1000)}"
        
        context = OrchestratorContext(
            run_id=run_id,
            question=question,
            servo_motor_id=servo_motor_id
        )
        
        # Create agent run record
        db_run_id = self.create_agent_run(question, context)
        
        try:
            # Step 1: Supervisor analyzes the request
            supervisor_output = self.agents[AgentRole.SUPERVISOR].act(context)
            
            # Step 2: If monitoring is needed, run telemetry monitor
            if servo_motor_id and "monitor" in question.lower():
                telemetry_output = self.agents[AgentRole.TELEMETRY_MONITOR].act(context)
                
                # Step 3: If anomaly detected, search SOPs
                if context.anomaly_detected:
                    sop_output = self.agents[AgentRole.SOP_RESEARCHER].act(context)
                    
                    # Step 4: Apply speed adjustment if needed
                    if context.anomaly_details.get('recommended_speed_adjustment') != 'none':
                        speed_output = self.agents[AgentRole.SPEED_CONTROLLER].act(context)
            
            # Generate final response
            final_answer = self._generate_final_response(context)
            
            # Update agent run
            self.update_agent_run(run_id, "COMPLETED", final_answer)
            
            return {
                "success": True,
                "run_id": run_id,
                "answer": final_answer,
                "events": context.events,
                "agent_states": {
                    name: {
                        "status": state.status,
                        "output": state.output,
                        "error": state.error
                    }
                    for name, state in context.agent_states.items()
                },
                "anomaly_detected": context.anomaly_detected,
                "speed_adjusted": context.speed_adjustment.get('applied', False) if context.speed_adjustment else False
            }
            
        except Exception as e:
            error_msg = str(e)
            self.update_agent_run(run_id, "FAILED", error=error_msg)
            
            return {
                "success": False,
                "run_id": run_id,
                "error": error_msg,
                "events": context.events,
                "agent_states": {
                    name: {
                        "status": state.status,
                        "error": state.error
                    }
                    for name, state in context.agent_states.items()
                }
            }
    
    def _generate_final_response(self, context: OrchestratorContext) -> str:
        """Generate final synthesized response"""
        parts = []
        
        if context.anomaly_detected:
            severity = context.anomaly_details.get('severity', 'UNKNOWN')
            anomaly_type = context.anomaly_details.get('anomaly_type', 'unknown')
            parts.append(f"🚨 {severity} severity {anomaly_type} anomaly detected.")
        
        if context.speed_adjustment and context.speed_adjustment.get('applied'):
            parts.append(f"⚙️ Speed adjusted to {context.speed_adjustment['new_speed']} RPM.")
            parts.append(f"Reason: {context.speed_adjustment['reason']}")
        
        if context.sop_context:
            parts.append(f"\n📋 SOP Guidance:\n{context.sop_context[:500]}")
        
        if not parts:
            parts.append("✅ System operating normally. No anomalies detected.")
        
        return "\n\n".join(parts)


# Initialize orchestrator
orchestrator = Orchestrator()


# Flask routes
@app.route('/', methods=['GET'])
def index():
    """API information endpoint"""
    return jsonify({
        "name": "AI Orchestrator Service",
        "version": "2.0.0",
        "description": "Multi-agent system for robotic arm telemetry monitoring and speed control",
        "status": "running",
        "endpoints": {
            "health": {
                "path": "/health",
                "method": "GET",
                "description": "Health check endpoint"
            },
            "run": {
                "path": "/run",
                "method": "POST",
                "description": "Execute multi-agent orchestrator",
                "parameters": {
                    "question": "string (required) - Task or question for agents",
                    "servo_motor_id": "string (optional) - Specific servo motor ID",
                    "run_id": "string (optional) - Custom run identifier"
                }
            },
            "status": {
                "path": "/status/<run_id>",
                "method": "GET",
                "description": "Get execution status of a specific run"
            }
        },
        "agents": [
            "SupervisorAgent - Workflow coordination",
            "TelemetryMonitorAgent - Anomaly detection",
            "SOPResearcherAgent - Knowledge base search",
            "SpeedControllerAgent - Speed adjustment execution"
        ],
        "timestamp": datetime.utcnow().isoformat()
    })


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    try:
        # Test database connection
        orchestrator.db_client.execute_query("SELECT 1")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"
    
    return jsonify({
        "status": "healthy",
        "database": db_status,
        "model": os.getenv('OPENAI_MODEL', 'gpt-4-turbo-preview'),
        "timestamp": datetime.utcnow().isoformat()
    })


@app.route('/run', methods=['POST'])
def run_orchestrator():
    """Run the orchestrator"""
    try:
        data = request.json
        
        question = data.get('question')
        servo_motor_id = data.get('servo_motor_id')
        run_id = data.get('run_id')
        
        if not question:
            return jsonify({"error": "Question is required"}), 400
        
        result = orchestrator.run(question, servo_motor_id, run_id)
        
        return jsonify(result), 200 if result['success'] else 500
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route('/status/<run_id>', methods=['GET'])
def get_run_status(run_id: str):
    """Get status of a specific run"""
    try:
        query = """
            SELECT id, "clientRunId", question, status, "currentAgent",
                   "finalAnswer", "startedAt", "completedAt", "errorMessage"
            FROM "AIAgentRun"
            WHERE "clientRunId" = %s
        """
        results = orchestrator.db_client.execute_query(query, (run_id,))
        
        if not results:
            return jsonify({"error": "Run not found"}), 404
        
        return jsonify(results[0]), 200
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == '__main__':
    port = int(os.getenv('ORCHESTRATOR_PORT', 8009))
    host = os.getenv('ORCHESTRATOR_HOST', '0.0.0.0')
    
    print(f"🚀 Starting Orchestrator Service on {host}:{port}")
    print(f"📊 Database: {DATABASE_URL[:30]}...")
    print(f"🤖 LLM Model: {os.getenv('OPENAI_MODEL', 'gpt-4-turbo-preview')}")
    
    app.run(host=host, port=port, debug=True)
