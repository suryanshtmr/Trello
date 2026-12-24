import { SignupPage } from './pages/SignupPage.tsx';
import  {LoginPage}  from './pages/LoginPage.tsx';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { BoardListPage } from './pages/BoardListPage.tsx';
import { Layout } from './components/Layout.tsx';
import {BoardPage} from './pages/BoardPage.tsx';

function App() {
    return (
        <Routes>

            <Route path="/" element={<Navigate to="/boards" replace />} />

            <Route path="/signup" element={<SignupPage />} />

            <Route path="/login" element={<LoginPage />} />

            <Route
                path="/boards"
                element={
                    <ProtectedRoute>
                        <Layout>
                            <BoardListPage />
                        </Layout>
                    </ProtectedRoute>
                }
            />

            <Route
                path="/boards/:boardId"
                element={
                    <ProtectedRoute>
                        <Layout>
                            <BoardPage/>
                        </Layout>
                    </ProtectedRoute>
                }
            />

            <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
    );
}

export default App;