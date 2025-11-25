// src/pages/calendar/CalendarWriteForm.jsx
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./CalendarList.css";

function CalendarWriteForm() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawDate = searchParams.get("date");
  const [loginAccountId, setLoginAccountId] = useState(null);

  const [schedule_start, setSchedule_start] = useState("");
  const [schedule_end, setSchedule_end] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [reminder, setReminder] = useState(0);
  const [reminderUnit, setReminderUnit] = useState("MINUTE"); // MINUTE, HOUR, DAY
  const [importance, setImportance] = useState("NORMAL");
  const [isRecurring, setIsRecurring] = useState(false);
  const [repeatType, setRepeatType] = useState("WEEKLY"); // DAILY, WEEKLY, MONTHLY
  const [repeat_end, setRepeat_end] = useState("");
  const [days_of_week, setDays_of_week] = useState([]);

  // 시간 옵션 생성 (0~23시)
  const generateHourOptions = () => {
    const options = [];
    for (let hour = 0; hour < 24; hour++) {
      options.push(String(hour).padStart(2, "0"));
    }
    return options;
  };

  // 분 옵션 생성 (0, 10, 20, 30, 40, 50)
  const generateMinuteOptions = () => {
    return ["00", "10", "20", "30", "40", "50"];
  };

  const hourOptions = generateHourOptions();
  const minuteOptions = generateMinuteOptions();

  // 로그인 확인
  useEffect(() => {
    const id = localStorage.getItem("planitUserId");
    if (!id) {
      alert("로그인 후 사용 가능한 메뉴입니다.");
      navigate("/account/login");
      return;
    }
    setLoginAccountId(id);
  }, [navigate]);

  // URL 날짜로 시작/종료 시간 초기화
  useEffect(() => {
    if (!rawDate) return;

    // 날짜 부분만 추출
    const datePart = rawDate.includes("T") ? rawDate.split("T")[0] : rawDate;
    
    // 기본 시작 시간 09:00
    const startDate = datePart;
    const startTime = "09:00";
    setSchedule_start(`${startDate}|${startTime}`);
    
    // 종료 시간 10:00 (1시간 후)
    const endTime = "10:00";
    setSchedule_end(`${startDate}|${endTime}`);
  }, [rawDate]);

  // 반복일정 활성화 시 종료일은 빈 값으로 유지 (사용자가 직접 설정)
  // useEffect 제거 - 디폴트 값 없음

  const fetchWrite = async (requestBody) => {
    try {
      const response = await fetch("http://localhost:8080/eventWrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();
      console.log("▶ eventWrite response:", response.status, data);

      if (response.ok && data.rt === "OK") {
        alert("저장 성공");
        navigate("/calendar/list", { state: { reload: true } });
      } else {
        alert("저장 실패\n" + (data.message || "서버에서 실패 응답을 반환했습니다."));
      }
    } catch (err) {
      console.error("❌ fetch 오류:", err);
      alert("서버 통신 오류");
    }
  };

  const inputCheck = () => {
    if (!loginAccountId) {
      alert("로그인 정보가 없습니다. 다시 로그인해 주세요.");
      return false;
    }
    if (!title) {
      alert("제목을 입력하세요.");
      return false;
    }
    if (!content) {
      alert("내용을 입력하세요.");
      return false;
    }

    // 날짜와 시간 분리 및 검증
    if (!schedule_start || !schedule_start.includes("|")) {
      alert("시작 날짜와 시간을 입력하세요.");
      return false;
    }

    if (!schedule_end || !schedule_end.includes("|")) {
      alert("종료 날짜와 시간을 입력하세요.");
      return false;
    }

    const startParts = schedule_start.split("|");
    const endParts = schedule_end.split("|");
    const startDate = startParts[0];
    const startTime = startParts[1];
    const endDate = endParts[0];
    const endTime = endParts[1];

    if (!startDate || !startTime) {
      alert("시작 날짜와 시간을 모두 선택하세요.");
      return false;
    }

    if (!endDate || !endTime) {
      alert("종료 날짜와 시간을 모두 선택하세요.");
      return false;
    }

    // 날짜 형식 검증
    if (!startDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      alert("시작 날짜 형식이 올바르지 않습니다.");
      return false;
    }

    if (!endDate.match(/^\d{4}-\d{2}-\d{2}$/)) {
      alert("종료 날짜 형식이 올바르지 않습니다.");
      return false;
    }

    // 시간 형식 검증
    if (!startTime.match(/^\d{2}:\d{2}$/)) {
      alert("시작 시간 형식이 올바르지 않습니다.");
      return false;
    }

    if (!endTime.match(/^\d{2}:\d{2}$/)) {
      alert("종료 시간 형식이 올바르지 않습니다.");
      return false;
    }

    // 시작일시가 종료일시보다 늦은지 체크
    const startDateTime = new Date(`${startDate}T${startTime}:00`);
    const endDateTime = new Date(`${endDate}T${endTime}:00`);
    
    if (isNaN(startDateTime.getTime())) {
      alert("시작 날짜/시간이 올바르지 않습니다.");
      return false;
    }
    
    if (isNaN(endDateTime.getTime())) {
      alert("종료 날짜/시간이 올바르지 않습니다.");
      return false;
    }
    
    if (startDateTime >= endDateTime) {
      alert("종료 일시는 시작 일시보다 이후여야 합니다.");
      return false;
    }

    if (isRecurring) {
      // 반복 종료일을 설정하지 않으면 기본값 9999-12-31 사용
      const finalRepeatEnd = repeat_end && repeat_end.trim() !== "" ? repeat_end : "9999-12-31";

      // 반복 종료일이 시작일보다 빠른지 체크 (설정한 경우만)
      if (repeat_end && repeat_end.trim() !== "") {
        const repeatEndDate = new Date(`${repeat_end}T23:59:59`);
        if (isNaN(repeatEndDate.getTime())) {
          alert("반복 종료일이 올바르지 않습니다.");
          return false;
        }

        if (repeatEndDate < startDateTime) {
          alert("반복 종료일은 시작 날짜보다 이후여야 합니다.");
          return false;
        }
      }

      if (repeatType === "WEEKLY" && days_of_week.length === 0) {
        alert("반복 요일을 최소 1개 이상 선택하세요.");
        return false;
      }
    }
    return true;
  };

  // 리마인더를 분 단위로 변환
  const getReminderInMinutes = () => {
    if (reminder === 0) return 0;
    
    switch (reminderUnit) {
      case "MINUTE":
        return reminder;
      case "HOUR":
        return reminder * 60;
      case "DAY":
        return reminder * 60 * 24;
      default:
        return reminder;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputCheck()) return;

    // 날짜와 시간 조합 (YYYY-MM-DD|HH:MM -> YYYY-MM-DDTHH:MM)
    const startParts = schedule_start.split("|");
    const endParts = schedule_end.split("|");
    const startDate = startParts[0];
    const startTime = startParts[1];
    const endDate = endParts[0];
    const endTime = endParts[1];

    const requestBody = {
      event: {
        accountId: loginAccountId,
        title,
        content,
        scheduleStart: `${startDate}T${startTime}`,
        scheduleEnd: `${endDate}T${endTime}`,
        reminder: getReminderInMinutes(),
        importance,
      },
      repeat: isRecurring
        ? {
            repeatType: repeatType,
            intervalValue: 1,
            repeatEnd: repeat_end && repeat_end.trim() !== "" ? repeat_end : "9999-12-31",
            daysOfWeek: repeatType === "WEEKLY" ? days_of_week.join(",") : null,
          }
        : null,
    };

    console.log("▶ 전송 requestBody:", requestBody);
    fetchWrite(requestBody);
  };

  const toggleDay = (day, checked) => {
    setDays_of_week((prev) => {
      if (checked) return [...prev, day];
      return prev.filter((d) => d !== day);
    });
  };

  const getDayLabel = (day) => {
    const labels = {
      MONDAY: "월",
      TUESDAY: "화",
      WEDNESDAY: "수",
      THURSDAY: "목",
      FRIDAY: "금",
      SATURDAY: "토",
      SUNDAY: "일",
    };
    return labels[day] || day;
  };

  const handleGoList = () => {
    navigate("/calendar/list");
  };

  // 날짜/시간 변경 핸들러
  const handleStartDateChange = (e) => {
    const date = e.target.value;
    const parts = schedule_start.split("|");
    const currentTime = parts[1] || "09:00";
    setSchedule_start(`${date}|${currentTime}`);
  };

  const handleStartHourChange = (e) => {
    const hour = e.target.value;
    const parts = schedule_start.split("|");
    const currentDate = parts[0] || "";
    const currentMinute = parts[1] ? parts[1].split(":")[1] : "00";
    setSchedule_start(`${currentDate}|${hour}:${currentMinute}`);
  };

  const handleStartMinuteChange = (e) => {
    const minute = e.target.value;
    const parts = schedule_start.split("|");
    const currentDate = parts[0] || "";
    const currentHour = parts[1] ? parts[1].split(":")[0] : "09";
    setSchedule_start(`${currentDate}|${currentHour}:${minute}`);
  };

  const handleEndDateChange = (e) => {
    const date = e.target.value;
    const parts = schedule_end.split("|");
    const currentTime = parts[1] || "10:00";
    setSchedule_end(`${date}|${currentTime}`);
  };

  const handleEndHourChange = (e) => {
    const hour = e.target.value;
    const parts = schedule_end.split("|");
    const currentDate = parts[0] || "";
    const currentMinute = parts[1] ? parts[1].split(":")[1] : "00";
    setSchedule_end(`${currentDate}|${hour}:${currentMinute}`);
  };

  const handleEndMinuteChange = (e) => {
    const minute = e.target.value;
    const parts = schedule_end.split("|");
    const currentDate = parts[0] || "";
    const currentHour = parts[1] ? parts[1].split(":")[0] : "10";
    setSchedule_end(`${currentDate}|${currentHour}:${minute}`);
  };

  // 현재 값 파싱 (안전하게)
  const getDateTimeParts = () => {
    try {
      const startParts = schedule_start ? schedule_start.split("|") : ["", "09:00"];
      const endParts = schedule_end ? schedule_end.split("|") : ["", "10:00"];
      
      const startTimeParts = startParts[1] ? startParts[1].split(":") : ["09", "00"];
      const endTimeParts = endParts[1] ? endParts[1].split(":") : ["10", "00"];
      
      return {
        startDate: startParts[0] || "",
        startHour: startTimeParts[0] || "09",
        startMinute: startTimeParts[1] || "00",
        endDate: endParts[0] || "",
        endHour: endTimeParts[0] || "10",
        endMinute: endTimeParts[1] || "00"
      };
    } catch (error) {
      console.error("날짜/시간 파싱 오류:", error);
      return {
        startDate: "",
        startHour: "09",
        startMinute: "00",
        endDate: "",
        endHour: "10",
        endMinute: "00"
      };
    }
  };

  const { startDate, startHour, startMinute, endDate, endHour, endMinute } = getDateTimeParts();

  return (
    <div className="calendar-page">
      <div className="calendar-card calendar-write-card">
        <div className="calendar-card-header">
          <h4>일정 등록</h4>
        </div>
        <div className="calendar-card-body">
          <form onSubmit={handleSubmit}>
            <table className="calendar-form-table">
              <tbody>
                <tr>
                  <td className="label-cell">
                    <label htmlFor="title">제목</label>
                  </td>
                  <td className="field-cell">
                    <input
                      id="title"
                      name="title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="form-control"
                      placeholder="제목 입력"
                    />
                  </td>
                </tr>

                <tr>
                  <td className="label-cell label-top">
                    <label htmlFor="content">내용</label>
                  </td>
                  <td className="field-cell">
                    <textarea
                      id="content"
                      name="content"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="form-control calendar-content-textarea"
                      rows={8}
                      placeholder="내용 입력"
                    />
                  </td>
                </tr>

                <tr>
                  <td className="label-cell">
                    <label>시간</label>
                  </td>
                  <td className="field-cell">
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      {/* 시작 날짜/시간 */}
                      <span style={{ fontWeight: "500", minWidth: "35px", fontSize: "13px" }}>시작</span>
                      <input
                        type="date"
                        value={startDate || ""}
                        onChange={handleStartDateChange}
                        className="form-control"
                        style={{ width: "145px", padding: "6px 8px" }}
                      />
                      <select
                        value={startHour}
                        onChange={handleStartHourChange}
                        className="form-select"
                        style={{ width: "70px", padding: "6px 8px 6px 10px" }}
                      >
                        {hourOptions.map((hour) => (
                          <option key={`start-h-${hour}`} value={hour}>
                            {hour}
                          </option>
                        ))}
                      </select>
                      <span style={{ fontSize: "16px", fontWeight: "bold" }}>:</span>
                      <select
                        value={startMinute}
                        onChange={handleStartMinuteChange}
                        className="form-select"
                        style={{ width: "70px", padding: "6px 8px 6px 10px" }}
                      >
                        {minuteOptions.map((minute) => (
                          <option key={`start-m-${minute}`} value={minute}>
                            {minute}
                          </option>
                        ))}
                      </select>

                      <span style={{ fontWeight: "bold", margin: "0 4px", fontSize: "16px" }}>~</span>

                      {/* 종료 날짜/시간 */}
                      <span style={{ fontWeight: "500", minWidth: "35px", fontSize: "13px" }}>종료</span>
                      <input
                        type="date"
                        value={endDate || ""}
                        onChange={handleEndDateChange}
                        className="form-control"
                        style={{ width: "145px", padding: "6px 8px" }}
                      />
                      <select
                        value={endHour}
                        onChange={handleEndHourChange}
                        className="form-select"
                        style={{ width: "70px", padding: "6px 8px 6px 10px" }}
                      >
                        {hourOptions.map((hour) => (
                          <option key={`end-h-${hour}`} value={hour}>
                            {hour}
                          </option>
                        ))}
                      </select>
                      <span style={{ fontSize: "16px", fontWeight: "bold" }}>:</span>
                      <select
                        value={endMinute}
                        onChange={handleEndMinuteChange}
                        className="form-select"
                        style={{ width: "70px", padding: "6px 8px 6px 10px" }}
                      >
                        {minuteOptions.map((minute) => (
                          <option key={`end-m-${minute}`} value={minute}>
                            {minute}
                          </option>
                        ))}
                      </select>
                    </div>
                    <small className="text-muted" style={{ display: "block", marginTop: "8px" }}>
                      시간은 0~23시, 분은 10분 단위로 선택 가능합니다.
                    </small>
                  </td>
                </tr>

                <tr>
                  <td className="label-cell">
                    <label htmlFor="reminder">알림</label>
                  </td>
                  <td className="field-cell">
                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <input
                        id="reminder"
                        name="reminder"
                        type="number"
                        min="0"
                        value={reminder}
                        onChange={(e) => setReminder(Number(e.target.value))}
                        className="form-control"
                        style={{ width: "100px" }}
                      />
                      <select
                        value={reminderUnit}
                        onChange={(e) => setReminderUnit(e.target.value)}
                        className="form-select"
                        style={{ width: "100px" }}
                      >
                        <option value="MINUTE">분</option>
                        <option value="HOUR">시간</option>
                        <option value="DAY">일</option>
                      </select>
                      <span>전</span>
                    </div>
                    <small className="text-muted" style={{ display: "block", marginTop: "8px" }}>
                      일정 시작 시간을 기준으로 알림을 받습니다. (0 입력 시 알림 없음)
                    </small>
                  </td>
                </tr>

                <tr>
                  <td className="label-cell">
                    <label htmlFor="importance">중요도</label>
                  </td>
                  <td className="field-cell">
                    <select
                      id="importance"
                      name="importance"
                      value={importance}
                      onChange={(e) => setImportance(e.target.value)}
                      className="form-select"
                    >
                      <option value="LOW">낮음</option>
                      <option value="NORMAL">보통</option>
                      <option value="HIGH">높음</option>
                    </select>
                  </td>
                </tr>

                <tr>
                  <td className="label-cell">
                    <label htmlFor="recurring">반복 여부</label>
                  </td>
                  <td className="field-cell">
                    <select
                      id="recurring"
                      name="recurring"
                      value={isRecurring ? 1 : 0}
                      onChange={(e) => setIsRecurring(Number(e.target.value) === 1)}
                      className="form-select"
                    >
                      <option value={0}>없음</option>
                      <option value={1}>반복</option>
                    </select>
                  </td>
                </tr>

                {isRecurring && (
                  <>
                    <tr>
                      <td className="label-cell">
                        <label htmlFor="repeatType">반복 유형</label>
                      </td>
                      <td className="field-cell">
                        <select
                          id="repeatType"
                          name="repeatType"
                          value={repeatType}
                          onChange={(e) => {
                            setRepeatType(e.target.value);
                            setDays_of_week([]);
                          }}
                          className="form-select"
                        >
                          <option value="DAILY">매일</option>
                          <option value="WEEKLY">매주 (요일 지정)</option>
                          <option value="MONTHLY">매월 (같은 날짜)</option>
                        </select>
                        <small className="text-muted" style={{ display: "block", marginTop: "8px" }}>
                          {repeatType === "DAILY" && "매일 같은 시간에 반복됩니다."}
                          {repeatType === "WEEKLY" && "선택한 요일마다 반복됩니다."}
                          {repeatType === "MONTHLY" && "매월 같은 날짜에 반복됩니다."}
                        </small>
                      </td>
                    </tr>

                    {repeatType === "WEEKLY" && (
                      <tr>
                        <td className="label-cell">반복요일</td>
                        <td className="field-cell">
                          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                            {[
                              "MONDAY",
                              "TUESDAY",
                              "WEDNESDAY",
                              "THURSDAY",
                              "FRIDAY",
                              "SATURDAY",
                              "SUNDAY",
                            ].map((day) => (
                              <label key={day} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                <input
                                  type="checkbox"
                                  name="daysOfWeek"
                                  value={day}
                                  checked={days_of_week.includes(day)}
                                  onChange={(e) => toggleDay(day, e.target.checked)}
                                />
                                {getDayLabel(day)}
                              </label>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}

                    <tr>
                      <td className="label-cell">
                        <label htmlFor="repeatEnd">반복 종료일</label>
                      </td>
                      <td className="field-cell">
                        <input
                          id="repeatEnd"
                          name="repeatEnd"
                          type="date"
                          value={repeat_end}
                          onChange={(e) => setRepeat_end(e.target.value)}
                          className="form-control"
                        />
                        <small className="text-muted" style={{ display: "block", marginTop: "8px" }}>
                          이 날짜까지 반복 일정이 생성됩니다. (미입력 시 무제한 반복)
                        </small>
                      </td>
                    </tr>
                  </>
                )}

                <tr>
                  <td colSpan={2} className="calendar-form-actions">
                    <button type="submit" className="calendar-btn-primary">
                      저장
                    </button>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="calendar-btn-secondary"
                    >
                      다시작성
                    </button>
                    <button
                      type="button"
                      onClick={handleGoList}
                      className="calendar-btn-secondary"
                    >
                      목록
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CalendarWriteForm;