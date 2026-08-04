/* ============================================
   CLOUD GRID — AWS SETUP & HELP GUIDE PAGE
   Clean outline icons, text-only sidebar navigation,
   and clean header without top/bottom action buttons.
   ============================================ */

export function renderGuide() {
  setTimeout(() => {
    initGuideScrollSpy();
  }, 100);

  return `
    <div style="min-height: 100vh; background: #ffffff; color: #1a1a1a; font-family: 'Inter', system-ui, -apple-system, sans-serif;">
      
      <!-- Top Navigation Header Bar (Title Only) -->
      <div style="
        position: sticky; top: 0; z-index: 40;
        background: #ffffff; border-bottom: 1px solid #e5e7eb;
        padding: 16px 32px; display: flex; align-items: center; justify-content: space-between;
        box-shadow: 0 1px 3px rgba(0,0,0,0.05);
      ">
        <div style="display: flex; align-items: center; gap: 12px;">
          <img src="/logo-dark.png" alt="CloudGrid Badge" style="width: 32px; height: 32px; object-fit: contain;" />
          <div>
            <h1 style="margin: 0; font-size: 16px; font-weight: 800; color: #111827; line-height: 1.2;">Cloud Grid Setup & Integration Guide</h1>
            <span style="font-size: 11px; color: #6b7280;">Step-by-step instructions to connect AWS & configure monitoring</span>
          </div>
        </div>
      </div>

      <!-- Main Layout: Sticky Sidebar + Content -->
      <div style="display: flex; max-width: 1280px; margin: 0 auto; min-height: calc(100vh - 65px);">
        
        <!-- Sticky Sidebar Navigation (Clean Text Only) -->
        <aside style="
          width: 280px; flex-shrink: 0; border-right: 1px solid #e5e7eb;
          padding: 32px 16px; position: sticky; top: 65px; height: calc(100vh - 65px);
          overflow-y: auto; background: #fafafa;
        ">
          <div style="font-size: 11px; font-weight: 800; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 16px; padding-left: 12px;">
            TABLE OF CONTENTS
          </div>
          <nav style="display: flex; flex-direction: column; gap: 4px;">
            <a href="#sec-getting-started" class="guide-nav-link active" onclick="smoothScrollTo('sec-getting-started', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #f59e0b; background: rgba(245,158,11,0.1); font-size: 13px; font-weight: 700; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid #f59e0b;
            ">
              1. Getting Started
            </a>
            <a href="#sec-iam-user" class="guide-nav-link" onclick="smoothScrollTo('sec-iam-user', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              2. Creating IAM User
            </a>
            <a href="#sec-access-keys" class="guide-nav-link" onclick="smoothScrollTo('sec-access-keys', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              3. Getting Access Keys
            </a>
            <a href="#sec-iam-policies" class="guide-nav-link" onclick="smoothScrollTo('sec-iam-policies', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              4. Required IAM Policies
            </a>
            <a href="#sec-s3-access" class="guide-nav-link" onclick="smoothScrollTo('sec-s3-access', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              5. Setting Up S3 Access
            </a>
            <a href="#sec-sns-alerts" class="guide-nav-link" onclick="smoothScrollTo('sec-sns-alerts', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              6. SNS Alerts Setup
            </a>
            <a href="#sec-connecting" class="guide-nav-link" onclick="smoothScrollTo('sec-connecting', event)" style="
              display: flex; align-items: center; padding: 10px 12px; border-radius: 8px;
              color: #4b5563; font-size: 13px; font-weight: 600; text-decoration: none;
              transition: all 0.15s; border-left: 3px solid transparent;
            ">
              7. Connecting to Cloud Grid
            </a>
          </nav>
        </aside>

        <!-- Right Main Guide Content -->
        <main style="flex: 1; padding: 40px 56px 80px; max-width: 900px;">
          
          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 1 — GETTING STARTED                     -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-getting-started" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Before You Begin</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Prerequisites and overview of Cloud Grid integrations</p>
            </div>

            <p style="font-size: 15px; color: #374151; line-height: 1.7; margin-bottom: 20px;">
              You will need:
            </p>
            <ul style="list-style-type: disc; padding-left: 24px; color: #374151; font-size: 14px; line-height: 1.8; margin-bottom: 28px;">
              <li>An active AWS account</li>
              <li>Admin access to AWS Console</li>
              <li>Your Cloud Grid portal running</li>
            </ul>

            <!-- What one Access Key gives you -->
            <div style="
              background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px; margin-bottom: 20px;
            ">
              <h3 style="margin: 0 0 16px 0; font-size: 15px; font-weight: 700; color: #111827;">What one Access Key gives you access to:</h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px 24px;">
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> EC2 Instances (all regions)
                </div>
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> S3 Buckets (all buckets)
                </div>
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> CloudWatch Logs
                </div>
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> Lambda Functions
                </div>
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> SSM Manager
                </div>
                <div style="display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; color: #1f2937;">
                  <span class="material-symbols-outlined text-[18px] text-green-600">check_circle</span> SNS Alerts
                </div>
              </div>
            </div>

            <!-- Info Box -->
            <div style="
              background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 8px; padding: 16px; color: #1e40af; font-size: 14px; font-weight: 500;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-blue-600 flex-shrink-0">info</span>
              <div><strong>One key connects everything</strong> — you do not need separate keys per service.</div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 2 — CREATING IAM USER                   -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-iam-user" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 1 — Create an IAM User</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Set up a dedicated programmatic user in AWS IAM</p>
            </div>

            <!-- Warning Box (Yellow/Orange) -->
            <div style="
              background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 16px; color: #92400e; font-size: 14px; font-weight: 600; margin-bottom: 24px;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-amber-600 flex-shrink-0">warning</span>
              <div>Never use your Root account keys. Always create a dedicated IAM user.</div>
            </div>

            <!-- Steps -->
            <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;">
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">1</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Go to <strong>AWS Console</strong> → search <strong>"IAM"</strong> → click IAM</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">2</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Left sidebar → click <strong>"Users"</strong></div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">3</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click <strong>"Create user"</strong> button (top right)</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">4</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Username: type <code>cloudgrid-user</code> (or any name)</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">5</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click Next → Next → Create user</div>
              </div>
            </div>

            <!-- Info Tip Box -->
            <div style="
              background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 8px; padding: 16px; color: #1e40af; font-size: 14px;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-blue-600 flex-shrink-0">info</span>
              <div><strong>Do not enable Console access</strong> — this user only needs programmatic access via Access Keys.</div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 3 — GETTING ACCESS KEYS                 -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-access-keys" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 2 — Generate Access Keys</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Generate security credentials for programmatic API access</p>
            </div>

            <!-- Steps -->
            <div style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 24px;">
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">1</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">In IAM → Users → click your new user</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">2</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click <strong>"Security credentials"</strong> tab</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">3</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Scroll down to <strong>"Access keys"</strong> section</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">4</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click <strong>"Create access key"</strong> button</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">5</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Select <strong>"Application running outside AWS"</strong></div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">6</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click Next → optionally add description</div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">7</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;">Click <strong>"Create access key"</strong></div>
              </div>
              <div style="display: flex; align-items: flex-start; gap: 14px;">
                <div style="width: 28px; height: 28px; border-radius: 50%; background: #f59e0b; color: #ffffff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px;">8</div>
                <div style="font-size: 14px; color: #374151; line-height: 1.6;"><strong>IMPORTANT:</strong> Click <strong>"Download .csv file"</strong> immediately</div>
              </div>
            </div>

            <!-- Critical Red Warning Box -->
            <div style="
              background: #fef2f2; border-left: 4px solid #ef4444; border-radius: 8px; padding: 16px; color: #991b1b; font-size: 14px; font-weight: 600; margin-bottom: 20px;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-red-600 flex-shrink-0">error</span>
              <div><strong>Critical</strong> — The Secret Access Key is shown <strong>ONLY ONCE</strong>. If you close this page without saving, you must create a new key. There is no way to recover it.</div>
            </div>

            <!-- Code Style Box -->
            <div style="
              background: #1a1a1a; border-radius: 8px; padding: 16px 20px; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #f59e0b; line-height: 1.8;
            ">
              <div>Access Key ID:     <span style="color: #ffffff;">AKIAIOSFODNN7EXAMPLE</span></div>
              <div>Secret Access Key: <span style="color: #ffffff;">wJalrXUtnFEMI/K7MDENG/bPxRfiCY...</span></div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 4 — REQUIRED IAM POLICIES               -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-iam-policies" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 3 — Attach Required Permissions</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Without these, Cloud Grid cannot monitor your infrastructure.</p>
            </div>

            <h4 style="font-size: 15px; font-weight: 700; color: #111827; margin: 0 0 14px 0;">How to attach policies:</h4>
            <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 28px;">
              <div style="font-size: 14px; color: #374151;">1. IAM → Users → click your user</div>
              <div style="font-size: 14px; color: #374151;">2. Click <strong>"Permissions"</strong> tab</div>
              <div style="font-size: 14px; color: #374151;">3. Click <strong>"Add permissions"</strong></div>
              <div style="font-size: 14px; color: #374151;">4. Select <strong>"Attach policies directly"</strong></div>
              <div style="font-size: 14px; color: #374151;">5. Search and add each policy below</div>
              <div style="font-size: 14px; color: #374151;">6. Click Next → Add permissions</div>
            </div>

            <!-- Table -->
            <div style="border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; margin-bottom: 20px;">
              <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
                <thead>
                  <tr style="background: #f59e0b; color: #ffffff; font-weight: 700;">
                    <th style="padding: 12px 16px;">POLICY NAME</th>
                    <th style="padding: 12px 16px;">PURPOSE</th>
                    <th style="padding: 12px 16px; width: 150px;">REQUIRED?</th>
                  </tr>
                </thead>
                <tbody style="color: #374151;">
                  <tr style="background: #ffffff; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AmazonEC2ReadOnlyAccess</td>
                    <td style="padding: 12px 16px;">View EC2 instances and details</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;"><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Required</td>
                  </tr>
                  <tr style="background: #f9fafb; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AmazonS3ReadOnlyAccess</td>
                    <td style="padding: 12px 16px;">List and view S3 buckets</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;"><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Required</td>
                  </tr>
                  <tr style="background: #ffffff; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">CloudWatchFullAccess</td>
                    <td style="padding: 12px 16px;">Read logs, metrics, alarms</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;"><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Required</td>
                  </tr>
                  <tr style="background: #f9fafb; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AmazonSSMFullAccess</td>
                    <td style="padding: 12px 16px;">Run remediation commands on EC2</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;"><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Required</td>
                  </tr>
                  <tr style="background: #ffffff; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AmazonBedrockFullAccess</td>
                    <td style="padding: 12px 16px;">AI threat analysis via Claude Haiku</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #16a34a;"><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Required</td>
                  </tr>
                  <tr style="background: #f9fafb; border-bottom: 1px solid #f3f4f6;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AWSLambda_ReadOnlyAccess</td>
                    <td style="padding: 12px 16px;">View Lambda functions</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #d97706;"><span class="material-symbols-outlined text-[15px] text-amber-600 align-middle mr-1">stars</span> Recommended</td>
                  </tr>
                  <tr style="background: #ffffff;">
                    <td style="padding: 12px 16px; font-family: monospace; font-weight: 600; color: #111827;">AmazonSNSFullAccess</td>
                    <td style="padding: 12px 16px;">Send email threat alerts</td>
                    <td style="padding: 12px 16px; font-weight: 700; color: #2563eb;"><span class="material-symbols-outlined text-[15px] text-blue-600 align-middle mr-1">notifications</span> For alerts only</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Green Info Box -->
            <div style="
              background: #f0fdf4; border-left: 4px solid #22c55e; border-radius: 8px; padding: 16px; color: #15803d; font-size: 14px;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-green-600 flex-shrink-0">info</span>
              <div><strong>Quick way:</strong> Search each policy name exactly as written above — AWS search is case sensitive.</div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 5 — S3 ACCESS                           -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-s3-access" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 4 — S3 Storage Access</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Automatic bucket discovery and security risk analysis</p>
            </div>

            <div style="
              background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; font-size: 14px; color: #374151; font-weight: 600; margin-bottom: 20px;
            ">
              S3 buckets are automatically visible using the same Access Key — no extra configuration needed.
            </div>

            <h4 style="font-size: 15px; font-weight: 700; color: #111827; margin: 0 0 12px 0;">Requirements checklist:</h4>
            <div style="display: flex; flex-direction: column; gap: 8px; font-size: 14px; color: #374151; margin-bottom: 24px;">
              <div><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> <code>AmazonS3ReadOnlyAccess</code> policy attached (Section 4)</div>
              <div><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> S3 buckets exist in your AWS account</div>
              <div><span class="material-symbols-outlined text-[15px] text-green-600 align-middle mr-1">check_circle</span> Buckets are in the same region as your credentials</div>
            </div>

            <h4 style="font-size: 15px; font-weight: 700; color: #111827; margin: 0 0 12px 0;">What Cloud Grid shows from S3:</h4>
            <ul style="list-style-type: disc; padding-left: 20px; font-size: 14px; color: #374151; line-height: 1.8; margin-bottom: 24px;">
              <li>Bucket names and regions</li>
              <li>Bucket size and object count</li>
              <li>Public access status (security risk indicator)</li>
              <li>Last modified date</li>
              <li>Encryption status</li>
            </ul>

            <!-- Warning Box -->
            <div style="
              background: #fffbeb; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 16px; color: #92400e; font-size: 14px; font-weight: 500;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-amber-600 flex-shrink-0">warning</span>
              <div>If your S3 buckets are in a different region than your selected region in Cloud Grid, switch region in the top bar to see them.</div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 6 — SNS ALERTS SETUP                    -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-sns-alerts" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 5 — Email Alerts via SNS (Optional)</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Get instant email when a threat is detected.</p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px;">
              <div style="font-size: 14px; color: #374151;">1. AWS Console → search <strong>"SNS"</strong> → click Simple Notification Service</div>
              <div style="font-size: 14px; color: #374151;">2. Left sidebar → click <strong>"Topics"</strong></div>
              <div style="font-size: 14px; color: #374151;">3. Click <strong>"Create topic"</strong> (top right)</div>
              <div style="font-size: 14px; color: #374151;">4. Type: Standard (not FIFO)</div>
              <div style="font-size: 14px; color: #374151;">5. Name: <code>CloudGrid-Alerts</code></div>
              <div style="font-size: 14px; color: #374151;">6. Scroll down → click <strong>"Create topic"</strong></div>
              <div style="font-size: 14px; color: #374151;">7. On the topic page → click <strong>"Create subscription"</strong></div>
              <div style="font-size: 14px; color: #374151;">8. Protocol: select <strong>"Email"</strong></div>
              <div style="font-size: 14px; color: #374151;">9. Endpoint: enter your email address</div>
              <div style="font-size: 14px; color: #374151;">10. Click <strong>"Create subscription"</strong></div>
              <div style="font-size: 14px; color: #374151;">11. Check your email → click confirmation link AWS sends</div>
              <div style="font-size: 14px; color: #374151;">12. Copy the Topic ARN from the topic page</div>
            </div>

            <!-- Code Block -->
            <div style="
              background: #1a1a1a; border-radius: 8px; padding: 16px 20px; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: #f59e0b; margin-bottom: 20px; line-height: 1.7;
            ">
              <div style="color: #9ca3af; font-size: 11px; margin-bottom: 4px;">YOUR ARN WILL LOOK LIKE THIS:</div>
              <div style="color: #ffffff;">arn:aws:sns:ap-south-1:866253418980:CloudGrid-Alerts</div>
            </div>

            <!-- Info Box -->
            <div style="
              background: #eff6ff; border-left: 4px solid #3b82f6; border-radius: 8px; padding: 16px; color: #1e40af; font-size: 14px;
              display: flex; align-items: center; gap: 10px;
            ">
              <span class="material-symbols-outlined text-[18px] text-blue-600 flex-shrink-0">info</span>
              <div><strong>One SNS topic supports unlimited email subscribers.</strong> Add your whole team by creating multiple subscriptions.</div>
            </div>
          </section>

          <hr style="border: 0; border-top: 1px solid #f3f4f6; margin: 40px 0;" />

          <!-- ═══════════════════════════════════════════════ -->
          <!-- SECTION 7 — CONNECTING TO CLOUD GRID            -->
          <!-- ═══════════════════════════════════════════════ -->
          <section id="sec-connecting" style="scroll-margin-top: 90px; margin-bottom: 60px;">
            <div style="border-left: 4px solid #f59e0b; padding-left: 14px; margin-bottom: 24px;">
              <h2 style="font-size: 26px; font-weight: 800; color: #111827; margin: 0 0 6px 0;">Step 6 — Register in Cloud Grid Portal</h2>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">Final step: Input credentials into Cloud Grid to begin monitoring</p>
            </div>

            <div style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 28px;">
              <div style="font-size: 14px; color: #374151;">1. In Cloud Grid → click <strong>"AWS Credentials"</strong> in sidebar</div>
              <div style="font-size: 14px; color: #374151;">2. Click <strong>"Register AWS Endpoint"</strong></div>
              <div style="font-size: 14px; color: #374151;">
                3. Fill in:
                <ul style="list-style-type: disc; padding-left: 24px; margin-top: 8px; line-height: 1.8;">
                  <li><strong>Logical Account Label:</strong> e.g. <code>PRODUCTION</code> or <code>MY-AWS</code></li>
                  <li><strong>Access Key ID:</strong> paste from your CSV file</li>
                  <li><strong>Secret Access Key:</strong> paste from your CSV file</li>
                  <li><strong>Primary Region:</strong> select where your EC2/S3 are</li>
                  <li><strong>SNS Topic ARN:</strong> paste if you set up alerts (optional)</li>
                </ul>
              </div>
              <div style="font-size: 14px; color: #374151;">4. Click <strong>"Register Account"</strong></div>
              <div style="font-size: 14px; color: #374151;">5. Green status pill will show <strong>"● Connected"</strong></div>
            </div>

            <!-- Final Success Box -->
            <div style="
              background: #f0fdf4; border-left: 4px solid #22c55e; border-radius: 12px; padding: 24px; color: #15803d; font-size: 14px; line-height: 1.8;
            ">
              <div style="font-size: 16px; font-weight: 800; margin-bottom: 12px; color: #166534; display: flex; align-items: center; gap: 8px;">
                <span class="material-symbols-outlined text-[20px] text-green-600">check_circle</span> You're all set! Cloud Grid will now:
              </div>
              <div>→ Show all EC2 instances in your selected region</div>
              <div>→ Show all S3 buckets in your account</div>
              <div>→ Monitor CloudWatch logs for threats</div>
              <div>→ Send email alerts for CRITICAL and HIGH threats</div>
              <div>→ Auto-remediate via SSM when threats are detected</div>
            </div>
          </section>

          <!-- ═══════════════════════════════════════════════ -->
          <!-- BOTTOM OF PAGE — FOOTER                        -->
          <!-- ═══════════════════════════════════════════════ -->
          <div style="
            margin-top: 60px; padding-top: 24px; border-top: 1px solid #e5e7eb;
            display: flex; justify-content: center;
          ">
            <div style="font-size: 12px; color: #9ca3af; text-align: center;">
              Cloud Grid v3.0.1 · GLA University Project · Built with AWS Bedrock, Lambda, SSM, CloudWatch
            </div>
          </div>

        </main>
      </div>

    </div>
  `;
}

// ── Smooth Scroll Helper ──────────────────────────────────────────
window.smoothScrollTo = function (targetId, e) {
  if (e) e.preventDefault();
  const el = document.getElementById(targetId);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' });
    // Update active class manually
    document.querySelectorAll('.guide-nav-link').forEach(link => {
      link.style.color = '#4b5563';
      link.style.background = 'transparent';
      link.style.borderLeftColor = 'transparent';
      link.style.fontWeight = '600';
    });
    const activeLink = document.querySelector(`.guide-nav-link[href="#${targetId}"]`);
    if (activeLink) {
      activeLink.style.color = '#f59e0b';
      activeLink.style.background = 'rgba(245,158,11,0.1)';
      activeLink.style.borderLeftColor = '#f59e0b';
      activeLink.style.fontWeight = '700';
    }
  }
};

// ── ScrollSpy Observer ───────────────────────────────────────────
function initGuideScrollSpy() {
  const sections = document.querySelectorAll('section[id^="sec-"]');
  if (!sections.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        document.querySelectorAll('.guide-nav-link').forEach(link => {
          link.style.color = '#4b5563';
          link.style.background = 'transparent';
          link.style.borderLeftColor = 'transparent';
          link.style.fontWeight = '600';
        });
        const activeLink = document.querySelector(`.guide-nav-link[href="#${id}"]`);
        if (activeLink) {
          activeLink.style.color = '#f59e0b';
          activeLink.style.background = 'rgba(245,158,11,0.1)';
          activeLink.style.borderLeftColor = '#f59e0b';
          activeLink.style.fontWeight = '700';
        }
      }
    });
  }, {
    rootMargin: '-20% 0px -70% 0px',
    threshold: 0
  });

  sections.forEach(section => observer.observe(section));
}
