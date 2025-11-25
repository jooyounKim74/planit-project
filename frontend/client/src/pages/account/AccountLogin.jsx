// src/pages/account/AccountLogin.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../../assets/img/logo.png";
import Footer from "../../layouts/footer/Footer.jsx";
import "./Account.css"; // 공통 스타일

function AccountLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    accountId: "",
    password: "",
  });

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("http://localhost:8080/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) throw new Error("login fail");

      const data = await res.json();
      
      // ✅ 기존 방식 유지
      localStorage.setItem("loginUser", JSON.stringify(data));
      
      // ✅ 캘린더를 위한 userId 별도 저장
      localStorage.setItem("planitUserId", data.accountId);

      alert(`${data.displayName ?? data.accountId}님 환영합니다 :)`);

      // 로그인 성공 후 메인 캘린더로 이동
      navigate("/");
    } catch (err) {
      console.error(err);
      alert("아이디 또는 비밀번호를 확인해 주세요.");
    }
  };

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
            onClick={() => navigate("/onboarding")}
          >
            온보딩 보기
          </button>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="account-body">
        <div className="account-page">
          <div className="account-card">
            <h2 className="account-title">Planit 로그인</h2>
            <p className="account-subtitle">
              일정·루틴·할 일을 한 번에 정리해 보세요.
            </p>

            <form onSubmit={onSubmit} className="account-form">
              <div className="account-field">
                <label className="account-label">계정 ID</label>
                <input
                  type="text"
                  name="accountId"
                  value={form.accountId}
                  onChange={onChange}
                  className="account-input"
                  placeholder="planit_user"
                />
              </div>

              <div className="account-field">
                <label className="account-label">비밀번호</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={onChange}
                  className="account-input"
                  placeholder="비밀번호를 입력하세요"
                />
              </div>

              <button
                type="submit"
                className="account-btn-primary"
              >
                로그인
              </button>
            </form>

            <button
              type="button"
              onClick={() => navigate("/signup")}
              className="account-btn-secondary"
              style={{ marginTop: 10 }}
            >
              아직 계정이 없으신가요? 계정 만들기
            </button>

            <div className="account-footer-text">
              <Link to="/onboarding" className="account-link">
                ← 온보딩 다시 보기
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 공통 푸터 */}
      <Footer />
    </div>
  );
}

export default AccountLogin;