import { Card } from '../components/ui/Card';
import { HelpCircle, CheckCircle2, FileEdit, Sparkles } from 'lucide-react';
import styles from './WorkspacePages.module.css';

export function Help() {
  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Help & Support</h1>
          <p>How BriefReady turns unstructured client requests into actionable briefs.</p>
        </div>
      </div>

      <div className={styles.gridCards}>
        <Card className={styles.cardPad}>
          <div className={styles.stackSm}>
            <div className={styles.rowGap}>
              <Sparkles size={18} style={{ color: 'var(--color-accent)' }} />
              <h2 style={{ fontSize: '1.05rem' }}>How to analyse a project</h2>
            </div>
            <p className={styles.secondaryText}>
              1. Open <strong>New Analysis</strong> from the sidebar or header.
            </p>
            <p className={styles.secondaryText}>
              2. Enter a clear project title and paste the complete client message.
            </p>
            <p className={styles.secondaryText}>
              3. Select the source channel (WhatsApp, Telegram, Instagram, Email, or Manual) and
              submit to run Gemini analysis.
            </p>
          </div>
        </Card>

        <Card className={styles.cardPad}>
          <div className={styles.stackSm}>
            <div className={styles.rowGap}>
              <CheckCircle2 size={18} style={{ color: 'var(--color-success)' }} />
              <h2 style={{ fontSize: '1.05rem' }}>Understanding AI classifications</h2>
            </div>
            <p className={styles.secondaryText}>
              <strong>Confirmed requirements:</strong> Explicitly stated in the client message,
              backed by verbatim source text.
            </p>
            <p className={styles.secondaryText}>
              <strong>Unclear requirements:</strong> Present in the request but ambiguous (e.g.,
              “modern UI” or “fast”).
            </p>
            <p className={styles.secondaryText}>
              <strong>Missing information:</strong> Critical details omitted by the client.
            </p>
          </div>
        </Card>

        <Card className={styles.cardPad}>
          <div className={styles.stackSm}>
            <div className={styles.rowGap}>
              <FileEdit size={18} style={{ color: 'var(--color-accent)' }} />
              <h2 style={{ fontSize: '1.05rem' }}>Editing project briefs</h2>
            </div>
            <p className={styles.secondaryText}>
              In <strong>Project Briefs</strong>, you can edit any section and save your version.
              BriefReady stores your edits separately so the original AI-generated analysis is
              never overwritten.
            </p>
          </div>
        </Card>

        <Card className={styles.cardPad}>
          <div className={styles.stackSm}>
            <div className={styles.rowGap}>
              <HelpCircle size={18} style={{ color: 'var(--color-info)' }} />
              <h2 style={{ fontSize: '1.05rem' }}>Support</h2>
            </div>
            <p className={styles.secondaryText}>
              Support contact details are not configured for this environment. If you encounter an
              API or database issue, check your backend health endpoint and Supabase project logs.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
