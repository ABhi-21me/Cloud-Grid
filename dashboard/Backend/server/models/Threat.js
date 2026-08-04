import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const Threat = sequelize.define('Threat', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  instanceId: {
    type: DataTypes.STRING(100),
    allowNull: false,
    defaultValue: 'i-unknown',
  },
  instanceName: {
    type: DataTypes.STRING(200),
    allowNull: false,
    defaultValue: 'Unknown',
  },
  severity: {
    type: DataTypes.ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'),
    allowNull: false,
    defaultValue: 'MEDIUM',
  },
  issue: {
    type: DataTypes.TEXT,
  },
  category: {
    type: DataTypes.STRING(100),
  },
  status: {
    type: DataTypes.STRING(50),
    defaultValue: 'Detected',
  },
  rawLog: {
    type: DataTypes.TEXT,
  },
  evidence: {
    type: DataTypes.TEXT,
  },
  action: {
    type: DataTypes.TEXT,
  },
  command: {
    type: DataTypes.TEXT,
  },
  source: {
    type: DataTypes.STRING(100),
    defaultValue: 'manual',
  },
  detectedAt: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  userId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true, // Allow null for legacy or global system threats
  },
  awsCredentialId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },
}, {
  tableName: 'threats',
  timestamps: true,
});

export default Threat;
