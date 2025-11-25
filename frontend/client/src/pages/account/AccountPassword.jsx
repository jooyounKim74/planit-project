// src/pages/account/AccountPassword.jsx
import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../../assets/img/logo.png";
import Footer from "../../layouts/footer/Footer.jsx";
import "./Account.css";

function AccountPassword() {
  const navigate = useNavigate();

  const [accountId, setAccountId] = useState("");
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    newPasswordConfirm: "",
  });

  useEffect(() => {
    const saved = localStorage.getItem("loginUser");
    if (!saved) {
      alert("로그인이 필요합니다.");
      navigate("/login");
      return;
    }
    const user = JSON.parse(saved);
    setAccountId(user.accountId);
  }, [navigate]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    if (!form.currentPassword.trim() || !form.newPassword.trim()) {
      alert("현재 비밀번호와 새 비밀번호를 모두 입력해 주세요.");
      return;
    }

    if (form.newPassword.length < 8) {
      alert("새 비밀번호는 8자 이상으로 설정해 주세요.");
      return;
    }

    if (form.newPassword !== form.newPasswordConfirm) {
      alert("새 비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:8080/api/members/${accountId}/password`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentPassword: form.currentPassword,
            newPassword: form.newPassword,
          }),
        }
      );

      if (res.status === 401) {
        alert("현재 비밀번호가 일치하지 않습니다.");
        return;
      }

      if (!res.ok) {
        const text = await res.text();
        alert(text || "비밀번호 변경 중 오류가 발생했습니다.");
        return;
      }

      alert("비밀번호가 성공적으로 변경되었습니다.");
      setForm({
        currentPassword: "",
        newPassword: "",
        newPasswordConfirm: "",
      });
      navigate("/account/profile");
    } catch (e) {
      console.error(e);
      alert("비밀번호 변경 중 오류가 발생했습니다.");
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
            onClick={() => navigate("/account/profile")}
          >
            계정 메인
          </button>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="account-body">
        <div className="account-page">
          <div className="account-card">
            <h2 className="account-title">비밀번호 변경</h2>
            <p className="account-subtitle">
              계정 보안을 위해 현재 비밀번호 확인 후 새 비밀번호로 변경합니다.
            </p>

            <form className="account-form" onSubmit={onSubmit}>
              <div className="account-field">
                <label className="account-label">현재 비밀번호</label>
                <input
                  className="account-input"
                  type="password"
                  name="currentPassword"
                  value={form.currentPassword}
                  onChange={onChange}
                  placeholder="현재 비밀번호를 입력해 주세요"
                />
              </div>

              <div className="account-field">
                <label className="account-label">새 비밀번호</label>
                <input
                  className="account-input"
                  type="password"
                  name="newPassword"
                  value={form.newPassword}
                  onChange={onChange}
                  placeholder="8자 이상, 안전한 비밀번호를 입력해 주세요"
                />
              </div>

              <div className="account-field">
                <label className="account-label">새 비밀번호 확인</label>
                <input
                  className="account-input"
                  type="password"
                  name="newPasswordConfirm"
                  value={form.newPasswordConfirm}
                  onChange={onChange}
                  placeholder="새 비밀번호를 한 번 더 입력해 주세요"
                />
              </div>

              <button type="submit" className="account-btn-primary">
                비밀번호 변경
              </button>
            </form>

            <p className="account-footer-text">
              <Link to="/account/profile" className="account-link">
                ← 계정 메인으로
              </Link>
            </p>
          </div>
        </div>
      </div>

      {/* 공통 푸터 */}
      <Footer />
    </div>
  );
}

export default AccountPassword;
