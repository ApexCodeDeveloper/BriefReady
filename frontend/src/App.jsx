import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { AllProjects } from './pages/AllProjects';
import { ProjectDetails } from './pages/ProjectDetails';
import { Analyze } from './pages/Analyze';
import { Result } from './pages/Result';
import { ProjectBriefs } from './pages/ProjectBriefs';
import { ClientQuestions } from './pages/ClientQuestions';
import { Insights } from './pages/Insights';
import { Integrations } from './pages/Integrations';
import { Settings } from './pages/Settings';
import { Help } from './pages/Help';
import './styles/globals.css';

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<AllProjects />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/analyze" element={<Analyze />} />
            <Route path="/result/:id" element={<Result />} />
            <Route path="/briefs" element={<ProjectBriefs />} />
            <Route path="/questions" element={<ClientQuestions />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/help" element={<Help />} />
          </Route>
          <Route path="/" element={<Login />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
