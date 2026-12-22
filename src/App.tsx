import { useRoute } from './router';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { SignCatalog } from './components/SignCatalog';
import { StudyMode } from './components/StudyMode';
import { LearnMode } from './components/LearnMode';
import { QuizSetup } from './components/QuizSetup';
import { QuizMode } from './components/QuizMode';
import { QuizResults } from './components/QuizResults';
import { ProgressDashboard } from './components/ProgressDashboard';
import { Favorites } from './components/Favorites';
import { Settings } from './components/Settings';
import { useStore } from './state/store';
import { CourseHome, LessonPage, ModulePage, ModuleTestPage } from './components/course/CoursePages';
import { ExamPage, LawsPage, MorePage, TestsPage } from './components/course/OtherPages';
import { ErrorBoundary } from './components/ErrorBoundary';

export function App() {
  const route = useRoute();
  const { ready } = useStore();
  if (!ready) return null;
  const key = route.path + '?' + route.query.toString();
  let page;
  switch (route.path) {
    case '/cards':
      page = <SignCatalog route={route} />;
      break;
    case '/study':
      page = <LearnMode />;
      break;
    case '/flash':
      page = <StudyMode />;
      break;
    case '/quiz':
      page = <QuizSetup />;
      break;
    case '/quiz/run':
      page = <QuizMode key={key} route={route} />;
      break;
    case '/results':
      page = <QuizResults />;
      break;
    case '/progress':
      page = <ProgressDashboard />;
      break;
    case '/favorites':
      page = <Favorites route={route} />;
      break;
    case '/settings':
      page = <Settings />;
      break;
    case '/signs':
      page = <SignCatalog route={route} />;
      break;
    case '/course':
      page = <CourseHome />;
      break;
    case '/course/module':
      page = <ModulePage key={key} route={route} />;
      break;
    case '/course/lesson':
      page = <LessonPage key={key} route={route} />;
      break;
    case '/course/test':
      page = <ModuleTestPage key={key} route={route} />;
      break;
    case '/tests':
      page = <TestsPage />;
      break;
    case '/exam':
      page = <ExamPage />;
      break;
    case '/laws':
      page = <LawsPage />;
      break;
    case '/more':
      page = <MorePage />;
      break;
    default:
      page = <Dashboard />;
  }
  return (
    <Layout path={route.path}>
      <ErrorBoundary key={key}>{page}</ErrorBoundary>
    </Layout>
  );
}
