// src/layouts/header/Header.jsx
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import "./Header.css";
import logo from "../../assets/img/logo.png";

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // 오늘 날짜
  const today = new Date().toISOString().slice(0, 10);
  const weekLater = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  // 상단 헤더 상태
  const [keyword, setKeyword] = useState("");
  const [showDetail, setShowDetail] = useState(false);

  // 상세검색 상태
  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(weekLater);
  const [statusPlanned, setStatusPlanned] = useState(true); // 예정
  const [statusDone, setStatusDone] = useState(false); // 완료
  const [importance, setImportance] = useState("ALL"); // 전체/높음/보통/낮음

  // 계정 상태 + 드롭다운 상태
  const [loginUser, setLoginUser] = useState(null);
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  // 라우트가 바뀔 때마다 로그인 정보 다시 읽기
  useEffect(() => {
    const saved = localStorage.getItem("loginUser");
    setLoginUser(saved ? JSON.parse(saved) : null);
    // 드롭다운 닫기
    setShowAccountMenu(false);
  }, [location]);

  const handleToggleDetail = () => {
    setShowDetail((prev) => !prev);
  };

  const handleReset = () => {
    setDateFrom(today);
    setDateTo(weekLater);
    setStatusPlanned(true);
    setStatusDone(false);
    setImportance("ALL");
  };

  // 🔍 검색 실행: 검색결과 페이지(/calendar/search)로 이동
  const handleSearch = () => {
    const trimmedKeyword = keyword.trim();

    const params = new URLSearchParams();
    
    // 키워드
    if (trimmedKeyword) {
      params.set("keyword", trimmedKeyword);
    }
    
    // 날짜 범위
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);

    // 상태값 (둘 다 false면 아무것도 안 나오므로 주의)
    params.set("planned", String(statusPlanned));
    params.set("done", String(statusDone));

    // 중요도 (백엔드에 맞게 NORMAL로 통일)
    let importanceValue = importance;
    if (importance === "MEDIUM") {
      importanceValue = "NORMAL"; // 백엔드가 NORMAL을 기대한다면
    }
    params.set("importance", importanceValue);

    // 페이지 초기값
    params.set("page", "1");

    // 디버그용
    console.log("🔍 검색 조건:", {
      keyword: trimmedKeyword,
      dateFrom,
      dateTo,
      status: {
        planned: statusPlanned,
        done: statusDone,
      },
      importance: importanceValue,
    });

    // 검색 결과 전용 페이지로 이동
    navigate(`/calendar/search?${params.toString()}`);

    // 상세검색 레이어 닫기
    setShowDetail(false);
  };

  /* ====== 계정 관련 핸들러 ====== */

  const handleLoginClick = () => {
    navigate("/login");
  };

  const handleLogout = () => {
    localStorage.removeItem("loginUser");
    setLoginUser(null);
    alert("로그아웃되었습니다.");
    navigate("/login");
  };

  const handleMyPage = () => {
    if (!loginUser) {
      navigate("/login");
      return;
    }
    // 마이페이지 → 계정 메인으로 이동
    navigate("/account/profile");
  };

  // 엔터 키로 검색 실행
  const handleKeywordKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="search-layout">
      {/* ===== 상단 헤더 ===== */}
      <header className="search-header">
        {/* 좌측 로고 */}
        <div className="header-left logo-area">
          <Link to="/">
            <img src={logo} alt="PlanIt Logo" className="logo-image" />
          </Link>
        </div>

        {/* 중앙 키워드 검색 + 상세검색 버튼 */}
        <div className="header-center">
          <input
            type="text"
            className="keyword-input"
            placeholder="키워드를 입력하세요"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeywordKeyDown}
          />
          <button
            type="button"
            className="detail-btn"
            onClick={handleToggleDetail}
          >
            {showDetail ? "상세검색 닫기" : "상세검색"}
          </button>
          <button 
            type="button" 
            className="search-btn" 
            onClick={handleSearch}
          >
            검색
          </button>
        </div>

        {/* 우측 계정 영역 */}
        <div className="header-right account-area">
          {/* 로그인 전: 로그인 버튼만 */}
          {!loginUser && (
            <button
              type="button"
              className="account-toggle"
              onClick={handleLoginClick}
            >
              로그인
            </button>
          )}

          {/* 로그인 후: 계정 드롭다운 */}
          {loginUser && (
            <div className="account-dropdown">
              <button
                type="button"
                className="account-toggle"
                onClick={() => setShowAccountMenu((prev) => !prev)}
              >
                {(loginUser.displayName || loginUser.accountId) + " 님 ▼"}
              </button>

              {showAccountMenu && (
                <ul className="account-menu">
                  <li onClick={handleMyPage}>마이페이지</li>
                  <li onClick={handleLogout}>로그아웃</li>
                </ul>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ===== 상세검색 레이어 ===== */}
      {showDetail && (
        <section className="detail-layer">
          <h3 className="detail-title">상세 검색</h3>

          {/* 기간 */}
          <div className="detail-row">
            <label className="detail-label">기간</label>
            <div className="detail-input-group">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <span className="date-separator">~</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          {/* 상태 */}
          <div className="detail-row">
            <label className="detail-label">상태</label>
            <div className="detail-input-group">
              <label>
                <input
                  type="checkbox"
                  checked={statusPlanned}
                  onChange={(e) => setStatusPlanned(e.target.checked)}
                />
                예정
              </label>
              <label style={{ marginLeft: "12px" }}>
                <input
                  type="checkbox"
                  checked={statusDone}
                  onChange={(e) => setStatusDone(e.target.checked)}
                />
                완료
              </label>
            </div>
          </div>

          {/* 중요도 */}
          <div className="detail-row">
            <label className="detail-label">중요도</label>
            <div className="detail-input-group importance-group">
              <label>
                <input
                  type="radio"
                  name="importance"
                  value="ALL"
                  checked={importance === "ALL"}
                  onChange={(e) => setImportance(e.target.value)}
                />
                전체
              </label>
              <label>
                <input
                  type="radio"
                  name="importance"
                  value="HIGH"
                  checked={importance === "HIGH"}
                  onChange={(e) => setImportance(e.target.value)}
                />
                높음
              </label>
              <label>
                <input
                  type="radio"
                  name="importance"
                  value="NORMAL"
                  checked={importance === "NORMAL"}
                  onChange={(e) => setImportance(e.target.value)}
                />
                보통
              </label>
              <label>
                <input
                  type="radio"
                  name="importance"
                  value="LOW"
                  checked={importance === "LOW"}
                  onChange={(e) => setImportance(e.target.value)}
                />
                낮음
              </label>
            </div>
          </div>

          {/* 버튼 영역 */}
          <div className="detail-actions">
            <button type="button" className="reset-btn" onClick={handleReset}>
              재설정
            </button>
            <button type="button" className="search-btn" onClick={handleSearch}>
              검색
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

export default Header;