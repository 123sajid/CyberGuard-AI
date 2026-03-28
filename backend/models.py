from sqlalchemy import Column, Integer, String, Float, DateTime, Text, Boolean, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base


class Tenant(Base):
    __tablename__ = "tenants"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    plan = Column(String, default="starter")
    created_at = Column(DateTime, default=datetime.utcnow)
    users = relationship("User", back_populates="tenant")
    logs = relationship("LogEntry", back_populates="tenant")


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String)
    role = Column(String, default="analyst")  # admin, analyst, viewer
    tenant_id = Column(Integer, ForeignKey("tenants.id"))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    tenant = relationship("Tenant", back_populates="users")


class LogEntry(Base):
    __tablename__ = "log_entries"
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"))
    raw_log = Column(Text)
    source_type = Column(String)  # firewall, siem, cloud, etc.
    filename = Column(String, nullable=True)
    # AI Analysis results
    threat_summary = Column(Text, nullable=True)
    threat_type = Column(String, nullable=True)
    severity = Column(String, nullable=True)   # Low/Medium/High/Critical
    risk_score = Column(Float, nullable=True)
    recommended_action = Column(Text, nullable=True)
    mitre_technique = Column(String, nullable=True)
    analyzed = Column(Boolean, default=False)
    is_mitigated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    tenant = relationship("Tenant", back_populates="logs")


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    role = Column(String)   # user / assistant
    content = Column(Text)
    log_entry_id = Column(Integer, ForeignKey("log_entries.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
