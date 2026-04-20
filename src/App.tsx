import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@/components/layout';
import { HomePage, TopicPage, PrinciplePage } from '@/pages';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path=":topicId" element={<TopicPage />} />
          <Route path=":topicId/:principleId" element={<PrinciplePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
