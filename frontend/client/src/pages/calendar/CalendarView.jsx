// src/pages/calendar/CalendarView.jsx
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./CalendarList.css";

// 알람 관련 import 추가
import { useEventReminder } from "../../hooks/useEventReminder";
import ReminderPopup from "../../components/calendar/ReminderPopup";

function CalendarView() {
  const [eventNo, setEventNo] = useState(0);
  const [event, setEvent] = useState({});
  const [repeat, setRepeat] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [clickedDate, setClickedDate] = useState(null);
  const [loginAccountId, setLoginAccountId] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  // 알람 Hook 적용
  const { reminderPopup, closeReminderPopup } = useEventReminder(loginAccountId);

  // 로그인 확인 추가
  useEffect(() => {
    const id = localStorage.getItem("planitUserId");
    if (id) {
      setLoginAccountId(id);
    }
  }, []);

  useEffect(() => {
    const queryParams = new URLSearchParams(location.search);
    const no = parseInt(queryParams.get("eventNo"), 10);
    const d = queryParams.get("date");

    console.log("📌 CalendarView params → eventNo:", no, " date:", d);

    if (!no) return;
    setEventNo(no);

    if (d) {
      setClickedDate(d);
    } else {
      setClickedDate(null);
    }

    fetchEventData(no);
  }, [location.search]);

  const fetchEventData = async (eventNo) => {
    try {
      const response = await fetch(
        `http://localhost:8080/eventView?eventNo=${eventNo}`
      );
      const data = await response.json();
      console.log("▶ eventView response:", data);
      
      if (data.rt === "OK") {
        setEvent(data.item);
        if (data.repeat) {
          setRepeat(data.repeat);
        } else {
          setRepeat(null);
        }
      } else {
        alert("일정 불러오기에 실패했습니다");
      }
    } catch (err) {
      console.error(err);
      alert("서버 통신 오류");
    }
  };

  // 화면에 보여줄 시간 계산
  const getDisplayDateTime = () => {
    if (!event.scheduleStart || !event.scheduleEnd) {
      return { start: "", end: "" };
    }

    const baseStart = new Date(event.scheduleStart);
    const baseEnd = new Date(event.scheduleEnd);
    const durationMs = baseEnd.getTime() - baseStart.getTime();

    let occurrenceStart = baseStart;
    if (clickedDate) {
      occurrenceStart = new Date(clickedDate);
    }

    const occurrenceEnd = new Date(occurrenceStart.getTime() + durationMs);

    const format = (d) => {
      const iso = d.toISOString();
      return iso.slice(0, 16).replace("T", " ");
    };

    return {
      start: format(occurrenceStart),
      end: format(occurrenceEnd),
    };
  };

  const fetchDelete = async (deleteType, scheduleDate) => {
    try {
      let url = `http://localhost:8080/eventDelete?eventNo=${eventNo}&deleteType=${deleteType}`;

      if (deleteType === "SINGLE" && scheduleDate) {
        url += `&scheduleDate=${encodeURIComponent(scheduleDate)}`;
      }

      console.log("🗑️ DELETE 요청:", url);

      const response = await fetch(url);
      const data = await response.json();

      console.log("🗑️ DELETE 응답:", data);

      if (response.ok && data.rt === "OK") {
        const message =
          deleteType === "ALL"
            ? "모든 반복 일정이 삭제되었습니다"
            : "일정이 삭제되었습니다";
        alert(message);

        navigate("/calendar/list");
      } else {
        alert(data.message || "삭제 실패");
      }
    } catch (err) {
      console.error(err);
      alert("서버 통신 오류");
    }
  };

  const handleList = () => {
    navigate("/calendar/list");
  };

  const handleModify = () => {
    navigate(`/calendar/modify?eventNo=${eventNo}`);
  };

  const handleDelete = () => {
    if (repeat) {
      // 반복 일정이면 모달 표시
      setShowDeleteModal(true);
    } else {
      // 일반 일정은 바로 삭제 확인
      if (window.confirm("정말 삭제할까요?")) {
        fetchDelete("SINGLE");
      }
    }
  };

  const handleDeleteSingle = () => {
    setShowDeleteModal(false);
    if (window.confirm("이 일정만 삭제하시겠습니까?")) {
      let scheduleDate = clickedDate || event.scheduleStart || null;

      if (!scheduleDate) {
        alert("삭제할 일정 날짜를 찾을 수 없습니다.");
        return;
      }

      console.log("🗑️ [handleDeleteSingle] 사용할 scheduleDate:", scheduleDate);

      fetchDelete("SINGLE", scheduleDate);
    }
  };

  const handleDeleteAll = () => {
    setShowDeleteModal(false);
    if (
      window.confirm(
        "모든 반복 일정을 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다."
      )
    ) {
      fetchDelete("ALL");
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteModal(false);
  };

  const getRepeatText = () => {
    if (!repeat) {
      return "없음";
    }

    const { repeatType, daysOfWeek, repeatEnd } = repeat;

    if (repeatType === "WEEKLY" && daysOfWeek) {
      const dayLabels = {
        MONDAY: "월",
        TUESDAY: "화",
        WEDNESDAY: "수",
        THURSDAY: "목",
        FRIDAY: "금",
        SATURDAY: "토",
        SUNDAY: "일",
      };

      const days = daysOfWeek
        .split(",")
        .map((day) => dayLabels[day.trim()] || day);
      const endText = repeatEnd ? ` (${repeatEnd}까지)` : "";

      return `매주 ${days.join(", ")}요일${endText}`;
    }

    if (repeatType === "DAILY") {
      const endText = repeatEnd ? ` (${repeatEnd}까지)` : "";
      return `매일${endText}`;
    }

    if (repeatType === "MONTHLY") {
      const endText = repeatEnd ? ` (${repeatEnd}까지)` : "";
      return `매월${endText}`;
    }

    return "반복";
  };

  const getReminderText = () => {
    if (!event.reminder || event.reminder === 0) return "알림 없음";
    if (event.reminder >= 60) return `${event.reminder / 60}시간 전`;
    return `${event.reminder}분 전`;
  };

  const getImportanceText = () => {
    const importanceMap = {
      LOW: "낮음",
      NORMAL: "보통",
      HIGH: "높음",
    };
    return importanceMap[event.importance] || event.importance || "보통";
  };

  const { start: displayStart, end: displayEnd } = getDisplayDateTime();

  return (
    <>
      <div className="calendar-page">
        <div className="calendar-card">
          <div className="calendar-card-header">
            <h3>일정 상세보기</h3>
          </div>
          <div className="calendar-card-body">
            <table className="calendar-table">
              <tbody>
                <tr>
                  <th>제목</th>
                  <td>{event.title}</td>
                </tr>
                <tr>
                  <th>내용</th>
                  <td style={{ whiteSpace: "pre-wrap" }}>{event.content}</td>
                </tr>
                <tr>
                  <th>시간</th>
                  <td>
                    {displayStart} ~ {displayEnd}
                  </td>
                </tr>
                <tr>
                  <th>알림</th>
                  <td>{getReminderText()}</td>
                </tr>
                <tr>
                  <th>중요도</th>
                  <td>{getImportanceText()}</td>
                </tr>
                <tr>
                  <th>반복 여부</th>
                  <td>
                    {getRepeatText()}
                    {repeat && (
                      <small
                        style={{
                          display: "block",
                          marginTop: "4px",
                          color: "#666",
                        }}
                      >
                        💡 삭제 시 이 일정만 삭제하거나 모든 반복 일정을 삭제할 수
                        있습니다.
                      </small>
                    )}
                  </td>
                </tr>
                <tr>
                  <td colSpan={2} className="calendar-form-actions">
                    <button
                      type="button"
                      className="calendar-btn-primary"
                      onClick={handleModify}
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      className="calendar-btn-danger"
                      onClick={handleDelete}
                    >
                      삭제
                    </button>
                    <button
                      type="button"
                      className="calendar-btn-secondary"
                      onClick={handleList}
                    >
                      목록
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 삭제 옵션 모달 */}
        {showDeleteModal && (
          <div className="calendar-modal-overlay" onClick={handleDeleteCancel}>
            <div
              className="calendar-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="calendar-modal-header">
                <h4>반복 일정 삭제</h4>
              </div>
              <div className="calendar-modal-body">
                <p>이 일정은 반복 일정입니다.</p>
                <p>어떻게 삭제하시겠습니까?</p>
              </div>
              <div className="calendar-modal-footer">
                <button
                  className="calendar-btn-warning"
                  onClick={handleDeleteSingle}
                >
                  이 일정만 삭제
                </button>
                <button
                  className="calendar-btn-danger"
                  onClick={handleDeleteAll}
                >
                  모든 반복 일정 삭제
                </button>
                <button
                  className="calendar-btn-secondary"
                  onClick={handleDeleteCancel}
                >
                  취소
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 알람 팝업 */}
      {reminderPopup && (
        <ReminderPopup 
          reminder={reminderPopup} 
          onClose={closeReminderPopup} 
        />
      )}
    </>
  );
}

export default CalendarView;