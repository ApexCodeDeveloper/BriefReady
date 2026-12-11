import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ArrowRight, Mail, MessageCircle, Send, Camera, FileText } from 'lucide-react';
import styles from './WorkspacePages.module.css';

const INTEGRATIONS = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    icon: MessageCircle,
    mvpStatus: 'Available (Manual Paste)',
    apiStatus: 'Planned — WhatsApp Business Cloud API',
    description:
      'Copy client project messages from WhatsApp and analyse them directly. Official Cloud API webhook ingestion is planned for a future release.',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    icon: Send,
    mvpStatus: 'Available (Manual Paste)',
    apiStatus: 'Planned — Telegram Bot API',
    description:
      'Paste Telegram client threads into New Analysis today. Official Telegram Bot API forwarding is planned next.',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    icon: Camera,
    mvpStatus: 'Available (Manual Paste)',
    apiStatus: 'Planned — Instagram Messaging API',
    description:
      'Analyse Instagram DM project inquiries via manual paste. Official API integration will require eligible business accounts and OAuth permissions.',
  },
  {
    id: 'email',
    name: 'Email',
    icon: Mail,
    mvpStatus: 'Available (Manual Paste)',
    apiStatus: 'Planned — OAuth / IMAP Sync',
    description:
      'Paste client email threads to extract confirmed, unclear, and missing requirements. Authenticated inbox sync is planned.',
  },
  {
    id: 'manual',
    name: 'Manual Entry',
    icon: FileText,
    mvpStatus: 'Available',
    apiStatus: 'Active',
    description:
      'Paste meeting notes, call transcripts, or any raw text directly into BriefReady for Gemini analysis.',
  },
];

export function Integrations() {
  const navigate = useNavigate();

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1>Integrations</h1>
          <p>
            Import client requests from your communication channels. In the current MVP, all
            channels support manual message paste while official API connectors are planned.
          </p>
        </div>
      </div>

      <div className={styles.gridCards}>
        {INTEGRATIONS.map((item) => (
          <Card key={item.id} className={styles.cardPad}>
            <div className={styles.stack}>
              <div className={styles.rowBetween}>
                <div className={styles.rowGap}>
                  <item.icon size={20} style={{ color: 'var(--color-accent)' }} />
                  <strong style={{ fontSize: '1rem' }}>{item.name}</strong>
                </div>
                <Badge variant="success">{item.mvpStatus}</Badge>
              </div>

              <p className={styles.secondaryText}>{item.description}</p>

              <div className={styles.rowBetween}>
                <Badge variant={item.apiStatus === 'Active' ? 'accent' : 'warning'}>
                  {item.apiStatus}
                </Badge>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/analyze?channel=${item.id}`)}
                >
                  Analyse from {item.name}
                  <ArrowRight size={14} />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
