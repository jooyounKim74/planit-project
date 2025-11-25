// src/pages/account/AccountMain.jsx
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../../assets/img/logo.png";
import Footer from "../../layouts/footer/Footer.jsx";
import "./Account.css";

function AccountMain() {
  const navigate = useNavigate();
  const [loginUser, setLoginUser] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("loginUser");
    if (saved) {
      setLoginUser(JSON.parse(saved));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("loginUser");
    setLoginUser(null);
    alert("로그아웃 되었습니다.");
    navigate("/login");
  };

  // 이름이 없으면 accountId로 대체
  const displayName =
    loginUser?.displayName && loginUser.displayName.trim().length > 0
      ? loginUser.displayName
      : loginUser?.accountId;

  return (
    <div className="account-wrapper">
      {/* 미니 헤더 */}
      <div className="account-topbar">
        <div className="account-topbar-inner">
          <button
            type="button"
            className="account-topbar-logo"
            onClick={() => navigate("/")}
            style={{ border: "none", background: "transparent", padding: 0 }}
          >
            <img src={logo} alt="Planit" />
          </button>
          <button
            className="account-topbar-skip"
            type="button"
            onClick={() => navigate("/")}
          >
            캘린더로
          </button>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="account-body">
        <div className="account-page">
          <div className="account-card">
            <h2 className="account-title">계정 정보</h2>

            {loginUser ? (
              <>
                <p className="account-subtitle">
                  {displayName}님 계정으로 로그인된 상태입니다.
                </p>

                <div className="account-info-box">
                  <div className="account-info-row">
                    <span className="account-info-label">계정 ID</span>
                    <span className="account-info-value">
                      {loginUser.accountId}
                    </span>
                  </div>
                  <div className="account-info-row">
                    <span className="account-info-label">이름</span>
                    <span className="account-info-value">
                      {loginUser.displayName || "-"}
                    </span>
                  </div>
                  {loginUser.email && (
                    <div className="account-info-row">
                      <span className="account-info-label">이메일</span>
                      <span className="account-info-value">
                        {loginUser.email}
                      </span>
                    </div>
                  )}
                </div>

                <div className="account-btn-group">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/account/edit/${loginUser.accountId}`)
                    }
                    className="account-btn account-btn-primary"
                  >
                    계정 정보 수정
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/account/password")}
                    className="account-btn account-btn-secondary"
                  >
                    비밀번호 변경
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="account-btn account-btn-outline"
                  >
                    로그아웃
                  </button>
                </div>

                <div className="account-footer-text" style={{ marginTop: 16 }}>
                  <Link to="/" className="account-link">
                    📅 캘린더로 돌아가기
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p
                  className="account-subtitle account-subtitle-empty"
                  style={{ marginBottom: 20, marginTop: 0 }}
                >
                  로그인 정보가 없습니다. 계정으로 로그인해 주세요.
                </p>
                <div className="account-btn-group">
                  <button
                    type="button"
                    onClick={() => navigate("/login")}
                    className="account-btn account-btn-primary"
                  >
                    로그인 하러 가기
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/signup")}
                    className="account-btn account-btn-secondary"
                  >
                    아직 계정이 없으신가요? 계정 만들기
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 공통 푸터 */}
      <Footer />
    </div>
  );
}

export default AccountMain;
