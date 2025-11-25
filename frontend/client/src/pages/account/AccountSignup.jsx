// src/pages/account/AccountSignup.jsx
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import logo from "../../assets/img/logo.png";
import Footer from "../../layouts/footer/Footer.jsx";
import "./Account.css";

function AccountSignup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    accountId: "",
    password: "",
    passwordConfirm: "",
    email: "",
    displayName: "",
    birth: "",
  });

  // ✅ ID 중복확인 결과 메시지
  const [idMessage, setIdMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    // ✅ 아이디는 영문+숫자만 허용
    if (name === "accountId") {
      const onlyEng = value.replace(/[^a-zA-Z0-9]/g, "");
      setForm((prev) => ({ ...prev, [name]: onlyEng }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // ✅ ID 중복확인 (백엔드 연동)
  const handleCheckId = async () => {
    const { accountId } = form;

    if (!accountId) {
      setIdMessage("아이디를 입력해주세요.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:8080/api/members/check-id?accountId=${encodeURIComponent(
          accountId
        )}`
      );

      if (!response.ok) {
        throw new Error(`서버 오류 : ${response.status}`);
      }

      const data = await response.json(); // { available: true/false }

      if (data.available) {
        setIdMessage("사용 가능한 아이디입니다. 😊");
      } else {
        setIdMessage("이미 사용 중인 아이디입니다. 😥");
      }
    } catch (error) {
      console.error("아이디 중복 체크 에러:", error);
      setIdMessage("중복 체크 중 오류가 발생했습니다.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ✅ 필수값 체크: accountId, password, email, displayName
    if (
      !form.accountId.trim() ||
      !form.password.trim() ||
      !form.email.trim() ||
      !form.displayName.trim()
    ) {
      alert("아이디, 비밀번호, 이메일, 이름은 필수입니다.");
      return;
    }
    if (form.password !== form.passwordConfirm) {
      alert("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    // ✅ 비밀번호 패턴 체크 (숫자 + 특수문자 + 정확히 8자)
    const passwordRegex =
      /^(?=.*[0-9])(?=.*[!@#$%^&*()_\-+=\[\]{};:'",.<>/?]).{8,15}$/;

    if (!passwordRegex.test(form.password)) {
      alert("비밀번호는 숫자와 특수문자를 포함한 8자리 이상 작성해야합니다.");
      return;
    }

    // ✅ 생년월일 포맷 정리: YYYYMMDD → YYYY-MM-DD 로 자동 변환
    let birth = form.birth.trim();
    if (birth) {
      // 숫자만 8자리인 경우: 20000130 → 2000-01-30
      if (/^\d{8}$/.test(birth)) {
        birth = `${birth.slice(0, 4)}-${birth.slice(4, 6)}-${birth.slice(
          6,
          8
        )}`;
      }
      // 그 외는 그대로 서버로 넘김 (백엔드에서 한 번 더 검증)
    }

    const { passwordConfirm, ...rest } = form;

    const payload = {
      ...rest,
      birth,
    };

    try {
      const response = await fetch("http://localhost:8080/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let msg = `회원가입 실패 (status: ${response.status})`;
        try {
          const errorText = await response.text();
          if (errorText) msg = errorText; // 예: "이미 사용 중인 이메일입니다."
        } catch (_) {
          // errorText 파싱 실패면 기본 메시지 사용
        }
        throw new Error(msg);
      }

      const data = await response.json();
      console.log("회원가입 결과:", data);

      alert("계정이 성공적으로 생성되었습니다! 🎉");
      navigate("/login");
    } catch (error) {
      console.error("회원가입 중 오류:", error);
      alert(error.message || "회원가입 중 오류가 발생했습니다. 다시 시도해주세요.");
    }
  };

  const handleReset = () => {
    setForm({
      accountId: "",
      password: "",
      passwordConfirm: "",
      email: "",
      displayName: "",
      birth: "",
    });
    setIdMessage("");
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
            onClick={() => navigate("/login")}
          >
            로그인
          </button>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="account-body">
        <div className="account-page signup">
          <div className="account-card">
            <h1 className="account-title">Planit 계정 만들기</h1>
            <p className="account-subtitle">
              기본 정보를 입력하고 Planit을 시작해 보세요.
            </p>

            <form className="account-form" onSubmit={handleSubmit}>
              {/* 계정 ID + 중복확인 */}
              <div className="account-field">
                <label className="account-label">계정 ID</label>
                <div className="account-id-row">
                  <input
                    className="account-input"
                    type="text"
                    name="accountId"
                    value={form.accountId}
                    onChange={handleChange}
                    placeholder="planit_user"
                  />
                  <button
                    type="button"
                    className="account-btn-small"
                    onClick={handleCheckId}
                  >
                    중복확인
                  </button>
                </div>
                {idMessage && (
                  <p className="account-id-message">{idMessage}</p>
                )}
              </div>

              {/* 비밀번호 */}
              <div className="account-field">
                <label className="account-label">비밀번호</label>
                <input
                  className="account-input"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="숫자·특수문자 포함 8자 이상"
                />
              </div>

              {/* 비밀번호 확인 */}
              <div className="account-field">
                <label className="account-label">비밀번호 확인</label>
                <input
                  className="account-input"
                  type="password"
                  name="passwordConfirm"
                  value={form.passwordConfirm}
                  onChange={handleChange}
                  placeholder="비밀번호를 한 번 더 입력"
                />
              </div>
              
              {/* 이메일 */}
              <div className="account-field">
                <label className="account-label">이메일</label>
                <input
                  className="account-input"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="example@planit.com"
                />
              </div>

              {/* 이름 */}
              <div className="account-field">
                <label className="account-label">이름</label>
                <input
                  className="account-input"
                  type="text"
                  name="displayName"
                  value={form.displayName}
                  onChange={handleChange}
                  placeholder="화면에 표시될 이름"
                />
              </div>

              {/* 생년월일 */}
              <div className="account-field">
                <label className="account-label">생년월일</label>
                <input
                  className="account-input"
                  type="text"
                  name="birth"
                  value={form.birth}
                  onChange={handleChange}
                  placeholder="YYYY-MM-DD 또는 YYYYMMDD"
                />
              </div>

              {/* 버튼 두 개 */}
              <button type="submit" className="account-btn-primary">
                계정 만들기
              </button>
              <button
                type="button"
                className="account-btn-secondary"
                onClick={handleReset}
              >
                다시 작성
              </button>
            </form>

            <p className="account-footer-text">
              이미 계정이 있으신가요?{" "}
              <Link to="/login" className="account-link">
                로그인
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

export default AccountSignup;
