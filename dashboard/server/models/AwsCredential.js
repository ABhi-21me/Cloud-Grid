import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';
import User from './User.js';

const AwsCredential = sequelize.define('AwsCredential', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  label: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { notEmpty: true, len: [1, 100] },
  },
  accessKeyId: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  secretAccessKey: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  region: {
    type: DataTypes.STRING(50),
    defaultValue: 'ap-south-1',
  },
  isDefault: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  snsTopicArn: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  snsEnabled: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  notificationFilters: {
    type: DataTypes.STRING(255),
    defaultValue: 'CRITICAL,HIGH', // Default to noisy alerts
    allowNull: true,
  },
}, {
  tableName: 'aws_credentials',
  timestamps: true,
});

// Associations
AwsCredential.belongsTo(User, { foreignKey: 'userId', onDelete: 'CASCADE' });
User.hasMany(AwsCredential, { foreignKey: 'userId' });

export default AwsCredential;
