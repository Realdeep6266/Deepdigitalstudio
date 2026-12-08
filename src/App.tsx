import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StudioProvider } from './context/StudioContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { PackagesPage } from './pages/PackagesPage';
import { ContactPage } from './pages/ContactPage';
import { FaceSearchPage } from './pages/FaceSearchPage';
import { AdminPage } from './pages/AdminPage';

const IS_ADMIN_STANDALONE = import.meta.env.VITE_APP_MODE === 'admin';

export function App() {
  if (IS_ADMIN_STANDALONE) {
    return (
      <StudioProvider>
        <BrowserRouter>
          <Layout adminStandalone>
            <Routes>
              <Route path="/" element={<AdminPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
      </StudioProvider>
    );
  }

  return (
    <StudioProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/wedding.html" element={<Navigate to="/" replace />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/about.html" element={<Navigate to="/about" replace />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services.html" element={<Navigate to="/services" replace />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/portfolio.html" element={<Navigate to="/portfolio" replace />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/packages.html" element={<Navigate to="/packages" replace />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/contact.html" element={<Navigate to="/contact" replace />} />
            <Route path="/face-search" element={<FaceSearchPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </StudioProvider>
  );
}
