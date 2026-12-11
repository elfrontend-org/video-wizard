import { workspacePage } from '@/server/auth/page-policy';
import { isContentAnalysisAvailable } from '@/server/config/ai';
import ContentIntelligence from './content-intelligence';

export const metadata = { title: 'Análisis de texto · Video Wizard' };

export default workspacePage('/content-intelligence', () => (
  <ContentIntelligence analysisAvailable={isContentAnalysisAvailable()} />
));
