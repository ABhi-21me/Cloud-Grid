import express from 'express';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import authMiddleware from '../middleware/auth.js';

const router = express.Router();
router.use(authMiddleware);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.join(__dirname, '../../');

/**
 * POST /api/simulate
 * body: { targetType: 'ec2' | 's3' | 'rds' | 'all', targetId?: string }
 */
router.post('/', async (req, res) => {
  const { targetType, targetId } = req.body;
  
  // Strict validation of targetId to prevent command injection
  if (targetId && typeof targetId === 'string' && /[^a-zA-Z0-9\-_.]/.test(targetId)) {
    return res.status(400).json({ error: 'Invalid characters in target ID' });
  }

  const credId = req.headers['x-aws-credential-id'];

  let args = ['attack-simulator.js'];
  if (credId) {
    args.push('--credential', credId);
  }
  
  if (targetType === 'ec2') {
    if (targetId) {
      args.push('--instance', targetId);
    } else {
      args.push('--all-ec2');
    }
  } else if (targetType === 's3') {
    if (targetId) {
      args.push('--bucket', targetId);
    } else {
      args.push('--all-s3');
    }

  } else if (targetType === 'all') {
    args.push('--all');
  } else {
    return res.status(400).json({ error: 'Invalid target type' });
  }

  console.log(`🚀 Running Simulation: node ${args.join(' ')}`);

  const child = spawn('node', args, { cwd: projectRoot });

  let stdout = '';
  let stderr = '';

  child.stdout.on('data', (data) => {
    stdout += data.toString();
  });

  child.stderr.on('data', (data) => {
    stderr += data.toString();
  });

  child.on('close', (code) => {
    if (code !== 0) {
      console.error(`❌ Simulation error (exit code ${code}): ${stderr}`);
      return res.status(500).json({ error: 'Simulation failed', detail: stderr });
    }
    
    console.log(`✅ Simulation output: ${stdout}`);
    res.json({ 
      message: 'Simulation completed successfully', 
      output: stdout,
      type: targetType,
      id: targetId 
    });
  });
});

export default router;
