// src/pages/Onboarding/Onboarding.jsx
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import logo from "../../assets/img/logo.png";
import imgWhy from "../../assets/img/onb_01_why.png";
import imgHow from "../../assets/img/onb_02_how.png";
import imgValue from "../../assets/img/onb_03_value.png";

import Footer from "../../layouts/footer/Footer.jsx";  // ✅ 푸터 추가
import "./Onboarding.css";

function Onboarding() {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);

  const slides = [
    {
      id: 1,
      badge: "WHY",
      title: "바쁜 하루, 놓치는 일정은 없나요?",
      description:
        "해야 할 일은 많고 기억해야 할 일정은 더 많은데,\n하루 계획을 관리할 시간은 부족하죠.\nPlanit은 이런 고민에서 시작됐어요.",
      illustration: imgWhy,
    },
    {
      id: 2,
      badge: "HOW",
      title: "일정·루틴·할 일을 한 번에 정리",
      description:
        "하루·주간·월간 일정을 한 화면에서 보고,\n알림과 반복 설정으로 중요한 일을 놓치지 않게 도와줘요.\n필요하다면 팀이나 가족과도 공유할 수 있어요.",
      illustration: imgHow,
    },
    {
      id: 3,
      badge: "VALUE",
      title: "당신의 하루가 더 가벼워집니다.",
      description:
        "계획을 세우면 하루가 정리되고,\n우선순위가 명확해져요.\n지금 Planit으로 당신만의 리듬을 만들어 보세요.",
      illustration: imgValue,
    },
  ];

  const handleStart = () => navigate("/login");

  // 3초 자동 슬라이드
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slideWidthPercent = 100 / slides.length;

  return (
    <div className="onboarding-wrapper">
      {/* 2px 상단 여백 */}
      <div style={{ height: "2px" }}></div>

      {/* ✅ 상단 네이비 미니 헤더 */}
      <div className="onboarding-topbar">
        <div className="topbar-inner">
          <Link to="/" className="topbar-logo">
            <img src={logo} alt="PlanIt Logo" />
          </Link>
          <button className="topbar-skip" onClick={handleStart}>
            건너뛰기
          </button>
        </div>
      </div>

      {/* 온보딩 본문 */}
      <div className="onboarding-body">
        <div className="onboarding-slider-container">
          {/* 슬라이드 영역 */}
          <div
            className="onboarding-slider-track"
            style={{
              width: `${slides.length * 100}%`,
              transform: `translateX(-${currentIndex * slideWidthPercent}%)`,
            }}
          >
            {slides.map((slide) => (
              <div
                className="onboarding-slide"
                key={slide.id}
                style={{ flex: `0 0 ${slideWidthPercent}%` }}
              >
                <div className="onboarding-illustration">
                  <img
                    src={slide.illustration}
                    alt={slide.title}
                    className="onboarding-illust-img"
                  />
                </div>

                <div className="onboarding-content">
                  <span className="onboarding-badge">{slide.badge}</span>
                  <h2 className="onboarding-title">{slide.title}</h2>
                  <p className="onboarding-desc">
                    {slide.description.split("\n").map((line, i) => (
                      <span key={i}>
                        {line}
                        <br />
                      </span>
                    ))}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* 하단 점 */}
          <div className="onboarding-dots">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={
                  idx === currentIndex
                    ? "onboarding-dot onboarding-dot-active"
                    : "onboarding-dot"
                }
                onClick={() => setCurrentIndex(idx)}
              />
            ))}
          </div>

          {/* 고정 CTA 버튼 */}
          <div className="onboarding-cta">
            <button
              className="onboarding-button-primary"
              onClick={handleStart}
            >
              로그인하고 시작하기
            </button>
            <button
              className="onboarding-button-secondary"
              onClick={() => navigate("/signup")}
            >
              아직 계정이 없으신가요? 계정 만들기
            </button>
          </div>
        </div>
      </div>

      {/* 2px 푸터 위 여백 */}
      <div style={{ height: "2px" }}></div>

      {/* ✅ 온보딩 푸터 추가 */}
      <Footer />
    </div>
  );
}

export default Onboarding;
