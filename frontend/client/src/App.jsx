// src/App.jsx
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import Header from "./layouts/header/Header.jsx";
import Footer from "./layouts/footer/Footer.jsx";
import Sidebar from "./layouts/sidebar/Sidebar.jsx";

import Onboarding from "./pages/onboarding/Onboarding.jsx";

// 계정 관련 페이지
import AccountLogin from "./pages/account/AccountLogin.jsx";
import AccountSignup from "./pages/account/AccountSignup.jsx";
import AccountMain from "./pages/account/AccountMain.jsx";
import AccountEdit from "./pages/account/AccountEdit.jsx";
import AccountPassword from "./pages/account/AccountPassword.jsx"; 

// 캘린더(일정) 관련 페이지
import CalendarList from "./pages/calendar/CalendarList.jsx";
import CalendarView from "./pages/calendar/CalendarView.jsx";
import CalendarWriteForm from "./pages/calendar/CalendarWriteForm.jsx";
import CalendarModifyForm from "./pages/calendar/CalendarModifyForm.jsx";
// 캘린더(일정) 검색 결과 관련 페이지
import CalendarSearchResult from "./pages/calendar/CalendarSearchResult.jsx";

import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

// 메인 레이아웃 (헤더 + 사이드바 + 메인 + 푸터)
function MainLayout() {
  return (
    <div className="App-root">
      {/* 상단 헤더 (검색헤더) */}
      <Header />

      {/* 가운데: 사이드바 + 메인 영역 */}
      <div className="App-main">
        <Sidebar />

        {/* 우측 메인 영역: 여기 안에 자식 라우트들이 렌더됨 */}
        <main className="App-content">
          <Outlet />
        </main>
      </div>

      {/* 하단 푸터 */}
      <Footer />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 1) 온보딩: 레이아웃 없이 단독 화면 */}
        <Route path="/onboarding" element={<Onboarding />} />

        {/* 2) 계정 관련 페이지: 모두 단독 화면(미니 헤더/푸터 구성) */}
        <Route path="/login" element={<AccountLogin />} />
        <Route path="/signup" element={<AccountSignup />} />
        <Route path="/account" element={<AccountMain />} />
        <Route path="/account/profile" element={<AccountMain />} /> 
        <Route path="/account/edit/:accountId" element={<AccountEdit />} />
        <Route path="/account/password" element={<AccountPassword />} />

        {/* 3) 메인 레이아웃이 감싸는 나머지 페이지들 */}
        <Route element={<MainLayout />}>
          {/* 홈: 메인 캘린더 */}
          <Route path="/" element={<CalendarList />} />

          {/* 캘린더 관련 라우트 */}
          <Route path="/calendar" element={<CalendarList />} />
          <Route path="/calendar/list" element={<CalendarList />} />
          <Route path="/calendar/view" element={<CalendarView />} />
          <Route path="/calendar/write" element={<CalendarWriteForm />} />
          <Route path="/calendar/modify" element={<CalendarModifyForm />} />
          
          {/* 검색 결과 전용 페이지 */}
          <Route path="/calendar/search" element={<CalendarSearchResult />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;