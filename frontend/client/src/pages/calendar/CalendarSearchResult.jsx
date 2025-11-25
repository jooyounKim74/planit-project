// src/pages/calendar/CalendarSearchResult.jsx
import { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import "./CalendarSearchResult.css";

const dayNames = ["일", "월", "화", "수", "목", "금", "토"];

function formatKoreanDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const date = String(d.getDate()).padStart(2, "0");
  const day = dayNames[d.getDay()];
  return `${year}-${month}-${date}(${day})`;
}

function formatTimeRange(startStr, endStr) {
  if (!startStr) return "";

  const formatOne = (s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return "";
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, "0");
    const ampm = h >= 12 ? "오후" : "오전";
    if (h === 0) h = 12;
    else if (h > 12) h = h - 12;
    return `${ampm} ${h}:${m}`;
  };

  const start = formatOne(startStr);
  const end = endStr ? formatOne(endStr) : "";
  return end ? `${start} ~ ${end}` : start;
}

function importanceLabel(importance) {
  switch (importance) {
    case "HIGH":
      return "중요 높음";
    case "NORMAL":
    case "MEDIUM":
      return "중요 보통";
    case "LOW":
      return "중요 낮음";
    default:
      return "중요도 없음";
  }
}

function CalendarSearchResult() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [futureEvents, setFutureEvents] = useState([]);
  const [pastEvents, setPastEvents] = useState([]);

  // 전체 개수 및 현재 페이지 범위
  const [futureTotal, setFutureTotal] = useState(0);
  const [pastTotal, setPastTotal] = useState(0);
  const [futureRange, setFutureRange] = useState({ start: 0, end: 0 });
  const [pastRange, setPastRange] = useState({ start: 0, end: 0 });

  // URL 파라미터에서 검색 조건 가져오기
  const keyword = searchParams.get("keyword") || "";
  const page = Number(searchParams.get("page")) || 1;
  const dateFrom = searchParams.get("dateFrom") || "";
  const dateTo = searchParams.get("dateTo") || "";
  const planned = searchParams.get("planned") === "true";
  const done = searchParams.get("done") === "true";
  const importance = searchParams.get("importance") || "ALL";
  const pageSize = 10;

  // URL 파라미터가 변경될 때마다 검색 실행
  useEffect(() => {
    fetchSearchResult();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]); // URL 전체를 의존성으로

  const fetchSearchResult = async () => {
    setLoading(true);
    setError("");

    try {
      // 로그인 사용자 정보 가져오기
      const loginUser = localStorage.getItem("loginUser");
      if (!loginUser) {
        setError("로그인이 필요합니다.");
        return;
      }

      const user = JSON.parse(loginUser);
      const accountId = user.accountId;

      console.log("🔍 검색 조건:", {
        accountId,
        keyword,
        dateFrom,
        dateTo,
        planned,
        done,
        importance,
      });

      // 기존 eventList API 사용
      const apiUrl = `http://localhost:8080/eventList?accountId=${encodeURIComponent(
        accountId
      )}`;
      console.log("🔍 API 요청:", apiUrl);

      const res = await fetch(apiUrl);

      if (!res.ok) {
        throw new Error(`요청 실패: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      console.log("📦 전체 일정 데이터:", data);

      if (data.rt !== "OK" || !Array.isArray(data.items)) {
        throw new Error("일정 데이터를 가져올 수 없습니다.");
      }

      // 클라이언트에서 필터링
      let filteredEvents = data.items;

      // 1) 키워드 필터링
      if (keyword.trim()) {
        const lowerKeyword = keyword.toLowerCase();
        filteredEvents = filteredEvents.filter((event) => {
          const title = (event.title || "").toLowerCase();
          const content = (event.content || "").toLowerCase();
          return title.includes(lowerKeyword) || content.includes(lowerKeyword);
        });
      }

      // 2) 날짜 필터링
      if (dateFrom) {
        const fromDate = new Date(dateFrom);
        fromDate.setHours(0, 0, 0, 0);
        filteredEvents = filteredEvents.filter((event) => {
          const eventDate = new Date(event.scheduleStart);
          return eventDate >= fromDate;
        });
      }

      if (dateTo) {
        const toDate = new Date(dateTo);
        toDate.setHours(23, 59, 59, 999);
        filteredEvents = filteredEvents.filter((event) => {
          const eventDate = new Date(event.scheduleStart);
          return eventDate <= toDate;
        });
      }

      // 3) 상태 필터링 (status: SCHEDULED, COMPLETED)
      const statusFilter = [];
      if (planned) statusFilter.push("SCHEDULED");
      if (done) statusFilter.push("COMPLETED");

      if (statusFilter.length > 0) {
        filteredEvents = filteredEvents.filter((event) =>
          statusFilter.includes(event.status)
        );
      }

      // 4) 중요도 필터링
      if (importance !== "ALL") {
        filteredEvents = filteredEvents.filter(
          (event) => event.importance === importance
        );
      }

      console.log("📊 필터링된 일정:", filteredEvents.length, "개");

      // 오늘 기준으로 미래/과거 분리
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const future = [];
      const past = [];

      filteredEvents.forEach((event) => {
        const eventDate = new Date(event.scheduleStart);
        eventDate.setHours(0, 0, 0, 0);

        const base = {
          eventNo: event.eventNo,
          title: event.title,
          content: event.content,
          startDateTime: event.scheduleStart,
          endDateTime: event.scheduleEnd,
          importance: event.importance,
          status: event.status,
        };

        if (eventDate >= now) {
          future.push(base);
        } else {
          past.push(base);
        }
      });

      // 날짜순 정렬 (미래: 오름차순, 과거: 내림차순)
      future.sort(
        (a, b) => new Date(a.startDateTime) - new Date(b.startDateTime)
      );
      past.sort(
        (a, b) => new Date(b.startDateTime) - new Date(a.startDateTime)
      );

      console.log("📊 미래 일정:", future.length, "개");
      console.log("📊 과거 일정:", past.length, "개");

      setFutureTotal(future.length);
      setPastTotal(past.length);

      // 페이지네이션 적용 (미래 + 과거 전체 기준)
      const allEvents = [...future, ...past];
      const totalCount = allEvents.length;
      const totalPages = Math.ceil(totalCount / pageSize);

      const startIdx = (page - 1) * pageSize;
      const endIdx = startIdx + pageSize;

      // 1) 미래 일정에서 현재 페이지에 들어갈 부분
      const futureInPage = future.slice(
        Math.max(0, startIdx),
        Math.min(future.length, endIdx)
      );

      // 2) 남는 슬롯에 과거 일정 채우기
      const remainingSlots = pageSize - futureInPage.length;
      const pastStartIdx = Math.max(0, startIdx - future.length);
      const pastInPage =
        remainingSlots > 0
          ? past.slice(pastStartIdx, pastStartIdx + remainingSlots)
          : [];

      // 현재 페이지에서의 인덱스 범위 계산 (1-based)
      let futureStart = 0,
        futureEnd = 0;
      if (futureInPage.length > 0) {
        const firstNo = futureInPage[0].eventNo;
        const lastNo = futureInPage[futureInPage.length - 1].eventNo;
        const firstIdx = future.findIndex((ev) => ev.eventNo === firstNo);
        const lastIdx = future.findIndex((ev) => ev.eventNo === lastNo);
        if (firstIdx !== -1 && lastIdx !== -1) {
          futureStart = firstIdx + 1;
          futureEnd = lastIdx + 1;
        }
      }

      let pastStart = 0,
        pastEnd = 0;
      if (pastInPage.length > 0) {
        const firstNo = pastInPage[0].eventNo;
        const lastNo = pastInPage[pastInPage.length - 1].eventNo;
        const firstIdx = past.findIndex((ev) => ev.eventNo === firstNo);
        const lastIdx = past.findIndex((ev) => ev.eventNo === lastNo);
        if (firstIdx !== -1 && lastIdx !== -1) {
          pastStart = firstIdx + 1;
          pastEnd = lastIdx + 1;
        }
      }

      setFutureEvents(futureInPage);
      setPastEvents(pastInPage);
      setTotalPages(totalPages || 1);
      setTotalCount(totalCount);
      setFutureRange({ start: futureStart, end: futureEnd });
      setPastRange({ start: pastStart, end: pastEnd });

      console.log("✅ 검색 완료");
    } catch (e) {
      console.error("❌ 검색 중 오류:", e);
      setError(e.message || "검색 중 알 수 없는 오류가 발생했습니다.");
      setFutureEvents([]);
      setPastEvents([]);
      setTotalPages(1);
      setTotalCount(0);
      setFutureTotal(0);
      setPastTotal(0);
      setFutureRange({ start: 0, end: 0 });
      setPastRange({ start: 0, end: 0 });
    } finally {
      setLoading(false);
    }
  };

  const onChangePage = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;

    // 현재 검색 조건 유지하면서 페이지만 변경
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(newPage));
    navigate(`/calendar/search?${params.toString()}`);
  };

  const hasResult =
    (futureEvents && futureEvents.length > 0) ||
    (pastEvents && pastEvents.length > 0);

  const renderRangeText = (total, range) => {
    if (!total) return "총 0개";
    if (!range.start || !range.end) return `총 ${total}개`;
    return `총 ${total}개 중 ${range.start}–${range.end}개`;
  };

  return (
    <div className="calendar-search-root">
      <div className="calendar-search-header">
        <div className="search-title-row">
          <h2 className="search-title">일정 검색 결과</h2>
          <div className="search-title-right">
            <button
              type="button"
              className="btn-back-calendar"
              onClick={() => navigate("/")}
            >
              ← 캘린더로 돌아가기
            </button>
          </div>
        </div>

        <div className="search-summary-row">
          <span className="keyword-label">
            검색어: <strong>{keyword || "전체"}</strong>
          </span>
          {hasResult && totalCount > 0 && (
            <>
              <span className="summary-divider">|</span>
              <span className="summary-sub">총 {totalCount}개</span>
            </>
          )}
        </div>
      </div>

      <div className="calendar-search-body">
        {loading && <div className="search-msg">검색 중입니다...</div>}

        {error && !loading && (
          <div className="search-msg search-error">{error}</div>
        )}

        {!loading && !error && !hasResult && (
          <div className="search-msg">조건에 맞는 일정이 없어요.</div>
        )}

        {!loading && !error && hasResult && (
          <>
            {futureEvents.length > 0 && (
              <section className="calendar-search-section">
                <div className="section-header sticky">
                  오늘 이후 일정 (오늘 포함) -{" "}
                  {renderRangeText(futureTotal, futureRange)}
                </div>
                <ul className="event-list">
                  {futureEvents.map((ev) => (
                    <li key={ev.eventNo} className="event-item">
                      <Link
                        to={`/calendar/view?eventNo=${ev.eventNo}`}
                        className="event-link"
                      >
                        <span className="event-date">
                          [{formatKoreanDate(ev.startDateTime)}]
                        </span>
                        <span className="event-time">
                          {formatTimeRange(
                            ev.startDateTime,
                            ev.endDateTime
                          )}
                        </span>
                        {ev.importance && ev.importance !== "NONE" && (
                          <span className="event-tag importance">
                            {importanceLabel(ev.importance)}
                          </span>
                        )}
                        <span className="event-title">
                          {ev.title || "(제목 없음)"}
                        </span>
                        {ev.content && (
                          <span className="event-content">
                            {" "}
                            - {ev.content}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {pastEvents.length > 0 && (
              <section className="calendar-search-section">
                <div className="section-header sticky">
                  오늘 이전 일정 (과거) -{" "}
                  {renderRangeText(pastTotal, pastRange)}
                </div>
                <ul className="event-list">
                  {pastEvents.map((ev) => (
                    <li key={ev.eventNo} className="event-item">
                      <Link
                        to={`/calendar/view?eventNo=${ev.eventNo}`}
                        className="event-link"
                      >
                        <span className="event-date">
                          [{formatKoreanDate(ev.startDateTime)}]
                        </span>
                        <span className="event-time">
                          {formatTimeRange(
                            ev.startDateTime,
                            ev.endDateTime
                          )}
                        </span>
                        {ev.importance && ev.importance !== "NONE" && (
                          <span className="event-tag importance">
                            {importanceLabel(ev.importance)}
                          </span>
                        )}
                        <span className="event-title">
                          {ev.title || "(제목 없음)"}
                        </span>
                        {ev.content && (
                          <span className="event-content">
                            {" "}
                            - {ev.content}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      {/* 하단 페이징만 중앙 정렬로 노출 */}
      {!loading && !error && hasResult && totalPages > 1 && (
        <div className="calendar-search-footer">
          <div className="search-pagination">
            <button
              type="button"
              className="page-btn"
              onClick={() => onChangePage(page - 1)}
              disabled={page <= 1}
            >
              ◀ 이전
            </button>

            <div className="page-numbers">
              {Array.from(
                { length: Math.min(totalPages, 10) },
                (_, i) => {
                  // 현재 페이지 근처만 표시 (최대 10개)
                  const start = Math.max(1, page - 5);
                  const pageNum = start + i;
                  if (pageNum > totalPages) return null;

                  return (
                    <button
                      key={pageNum}
                      type="button"
                      className={`page-num-btn ${
                        pageNum === page ? "active" : ""
                      }`}
                      onClick={() => onChangePage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  );
                }
              )}
            </div>

            <button
              type="button"
              className="page-btn"
              onClick={() => onChangePage(page + 1)}
              disabled={page >= totalPages}
            >
              다음 ▶
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CalendarSearchResult;
