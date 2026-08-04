import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const Scan = sequelize.define('Scan', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  findings: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  remediationsSuccessful: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  remediationsBlocked: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
  status: {
    type: DataTypes.STRING(50),
    defaultValue: 'completed',
  },
  triggeredBy: {
    type: DataTypes.STRING(100),
    defaultValue: 'manual',
  },
  userId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },
  awsCredentialId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },
}, {
  tableName: 'scans',
  timestamps: true,
});

export default Scan;
