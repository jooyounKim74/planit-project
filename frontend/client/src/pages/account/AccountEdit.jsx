// src/pages/account/AccountEdit.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import logo from "../../assets/img/logo.png";
import Footer from "../../layouts/footer/Footer.jsx";
import "./Account.css";

function AccountEdit() {
  const navigate = useNavigate();
  const { accountId } = useParams();

  const [form, setForm] = useState({
    accountId: "",
    password: "",
    email: "",
    displayName: "",
    birth: "",
  });

  // 최초 로드 값 저장용 (변경 여부 검사)
  const [originalForm, setOriginalForm] = useState(null);

  // 계정 정보 불러오기
  useEffect(() => {
    fetch(`http://localhost:8080/api/members/${accountId}`)
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        const base = {
          accountId: data.accountId,
          password: "",
          email: data.email ?? "",
          displayName: data.displayName ?? "",
          birth: data.birth ?? "",
        };
        setForm(base);
        setOriginalForm(base);
      })
      .catch(() =>
        alert("계정 정보를 불러오는 중 오류가 발생했습니다.")
      );
  }, [accountId]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // 변경 사항 있는지 체크 (ID/비밀번호 제외)
  const hasChanges = () => {
    if (!originalForm) return false;
    return (
      form.email !== originalForm.email ||
      form.displayName !== originalForm.displayName ||
      form.birth !== originalForm.birth
    );
  };

  // 어떤 필드가 변경됐는지 리스트로
  const getChangedFields = () => {
    if (!originalForm) return [];
    const changed = [];
    if (form.email !== originalForm.email) changed.push("이메일");
    if (form.displayName !== originalForm.displayName) changed.push("이름");
    if (form.birth !== originalForm.birth) changed.push("생년월일");
    return changed;
  };

  const onUpdate = async () => {
    // 1) 변경사항 없으면 막기
    if (!hasChanges()) {
      alert("변경된 내용이 없습니다.");
      return;
    }

    // 2) 비밀번호 없으면 막기
    if (!form.password || form.password.trim().length === 0) {
      alert("수정 사항을 저장하려면 비밀번호를 입력해 주세요.");
      return;
    }

    try {
      const payload = {
        email: form.email,
        displayName: form.displayName,
        birth: form.birth,
        currentPassword: form.password, // ✅ 서버 검증용
      };

      const res = await fetch(
        `http://localhost:8080/api/members/${accountId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      if (res.status === 401) {
        alert("비밀번호가 일치하지 않습니다.");
        return;
      }

      if (!res.ok) {
        throw new Error();
      }

      const changedFields = getChangedFields();
      const changedText =
        changedFields.length > 0 ? changedFields.join(", ") : "정보";

      alert(`${changedText}가(이) 수정되었습니다.`);

      // 로컬스토리지 로그인 정보도 같이 업데이트
      const saved = localStorage.getItem("loginUser");
      if (saved) {
        const prev = JSON.parse(saved);
        localStorage.setItem(
          "loginUser",
          JSON.stringify({
            ...prev,
            displayName: form.displayName,
            email: form.email,
          })
        );
      }

      // 비밀번호는 초기화
      setForm((prev) => ({ ...prev, password: "" }));
      // 원본 기준도 갱신
      setOriginalForm((prev) => ({
        ...prev,
        email: form.email,
        displayName: form.displayName,
        birth: form.birth,
      }));

      navigate("/account/profile");
    } catch (e) {
      console.error(e);
      alert("수정 중 오류가 발생했습니다.");
    }
  };

  const onDeactivate = async () => {
    if (!window.confirm("정말로 이 계정을 삭제하시겠습니까?")) return;

    // ✅ 삭제 시에도 같은 비밀번호 인풋 사용
    if (!form.password || form.password.trim().length === 0) {
      alert("계정을 삭제하려면 비밀번호를 입력해 주세요.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:8080/api/members/${accountId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPassword: form.password }), // ✅ 수정/삭제 공통
        }
      );

      if (res.status === 401) {
        alert("비밀번호가 일치하지 않습니다.");
        return;
      }

      if (!res.ok) throw new Error();

      alert("계정이 삭제되었습니다.");
      localStorage.removeItem("loginUser");
      navigate("/login");
    } catch (e) {
      console.error(e);
      alert("계정 삭제 중 오류가 발생했습니다.");
    }
  };

  const onReset = () => {
    if (!originalForm) return;
    setForm({
      ...originalForm,
      password: "",
    });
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
          <div className="account-card account-card-wide">
            <h2 className="account-title">계정 정보 수정</h2>

            <table className="account-table">
              <tbody>
                <tr>
                  <td className="account-td-label">계정 ID</td>
                  <td className="account-td-input">
                    <input
                      value={form.accountId}
                      disabled
                      className="account-table-input account-table-input-readonly"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="account-td-label">이메일</td>
                  <td className="account-td-input">
                    <input
                      type="text"
                      name="email"
                      value={form.email}
                      onChange={onChange}
                      className="account-table-input"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="account-td-label">이름</td>
                  <td className="account-td-input">
                    <input
                      type="text"
                      name="displayName"
                      value={form.displayName}
                      onChange={onChange}
                      className="account-table-input"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="account-td-label">생년월일</td>
                  <td className="account-td-input">
                    <input
                      type="text"
                      name="birth"
                      value={form.birth}
                      onChange={onChange}
                      placeholder="YYYY-MM-DD"
                      className="account-table-input"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="account-td-label">비밀번호</td>
                  <td className="account-td-input">
                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={onChange}
                      placeholder="계정 정보 수정/삭제 시 비밀번호 확인이 필요합니다."
                      className="account-table-input"
                    />
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="account-btn-group">
              <button
                onClick={onUpdate}
                className="account-btn account-btn-primary"
              >
                수정하기
              </button>
              <button
                onClick={onReset}
                className="account-btn account-btn-outline"
              >
                다시 작성
              </button>
              <button
                onClick={onDeactivate}
                className="account-btn account-btn-danger"
              >
                계정 삭제
              </button>
            </div>

            <div className="account-footer-text">
              <Link to="/account/profile" className="account-link">
                ← 계정 메인으로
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

export default AccountEdit;
