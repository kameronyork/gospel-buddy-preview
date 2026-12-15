
document.addEventListener("DOMContentLoaded", function() {
  const container = document.getElementById("current-prophet-comparison-visualization");

  container.innerHTML = `
    <div style="display: flex; gap: 20px; align-items: stretch;">
      <div id="current-prophet-comparison-sidebar" style="width: 200px; min-height: 400px; padding: 10px; border: 1px solid #ccc; border-radius: 8px; background-color: #f9f9f9;">
        <select id="comparison-select">
          <option value="">Select a Comparison</option>
          <option value="joseph_smith">Joseph Smith</option>
          <option value="brigham_young">Brigham Young</option>
          <option value="jesus">Jesus</option>
        </select>

        <div id="comparison-image-container" style="display:none; width: 130px; height: 130px; margin: 18px auto 10px; border-radius: 8px; overflow: hidden;">
          <img id="comparison-image" src="" alt="" style="width:100%; height:100%; object-fit:cover;">
        </div>

        <div id="comparison-details" style="margin-top: 18px; font-size: 12px; color: #666;">
          <p>The current prophet line is always shown.</p>
          <p>Select a comparison above to add another line.</p>
        </div>
      </div>

      <div style="flex: 1; min-width: 0; height: 430px;">
        <canvas id="currentProphetComparisonChart"></canvas>
      </div>
    </div>
  `;

  async function loadWikipediaComparisonImages(definitions) {
    const wikipediaItems = definitions.filter(item => item.wikipedia_title);
    if (!wikipediaItems.length) return;

    const titles = wikipediaItems.map(item => item.wikipedia_title).join("|");
    const url = `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&prop=pageimages&piprop=thumbnail&pithumbsize=500&titles=${encodeURIComponent(titles)}`;

    try {
      const response = await fetch(url, { cache: "default" });
      if (!response.ok) return;

      const payload = await response.json();
      const pages = Object.values(payload?.query?.pages || {});

      wikipediaItems.forEach(item => {
        const page = pages.find(p => p.title === item.wikipedia_title);
        if (page?.thumbnail?.source) item.image = page.thumbnail.source;
      });
    } catch (error) {
      console.warn("Could not load comparison portrait from Wikipedia:", error);
    }
  }

  function buildComparisonChart() {
    const source = window.prophetComparisonSource;
    if (!source) return;

    const {
      prophetData,
      conferenceLabels,
      conferences,
      conferenceMentions,
      comparisonMentions,
      comparisonDefinitions
    } = source;

    function conferenceDate(talk) {
      const year = Number(talk.year) || 0;
      const monthText = String(talk.month ?? "").trim().toLowerCase();
      const months = {
        january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3,
        april: 4, apr: 4, may: 5, june: 6, jun: 6, july: 7, jul: 7,
        august: 8, aug: 8, september: 9, sep: 9, sept: 9,
        october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12
      };
      const month = /^\d+$/.test(monthText) ? Number(monthText) : (months[monthText] || 1);
      return new Date(Date.UTC(year, month - 1, 1));
    }

    function currentProphetForConference(talk) {
      const date = conferenceDate(talk);

      // Keep the previous prophet through any vacancy and change over only
      // when the next prophet's presidency has begun.
      return prophetData
        .filter(prophet => {
          if (!prophet.date_became_prophet) return false;
          const start = new Date(`${prophet.date_became_prophet}T00:00:00Z`);
          return start <= date;
        })
        .sort((a, b) => new Date(b.date_became_prophet) - new Date(a.date_became_prophet))[0] || null;
    }

    function monthYearForConference(index) {
      const talk = conferences[index].sampleTalk;
      const date = conferenceDate(talk);
      return date.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC"
      });
    }

    // This line combines the separate prophet series from the first chart:
    // for each conference, use whichever person was Church President then.
    const currentProphetData = conferences.map((conference, index) => {
      const current = currentProphetForConference(conference.sampleTalk);
      if (!current) return 0;
      const id = conferenceLabels[index];
      return conferenceMentions[current.short_name]?.[id] || 0;
    });

    const currentDataset = {
      label: "Current Prophet",
      data: currentProphetData,
      borderColor: "rgb(77, 132, 204)",
      backgroundColor: "rgba(77, 132, 204, 0.20)",
      borderWidth: 3,
      fill: "origin",
      tension: 0.25,
      pointRadius: 0,
      pointHoverRadius: 4,
      pointHitRadius: 8,
      spanGaps: true
    };

    const ctx = document.getElementById("currentProphetComparisonChart").getContext("2d");
    const chart = new Chart(ctx, {
      type: "line",
      data: {
        labels: conferenceLabels,
        datasets: [currentDataset]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          title: {
            display: true,
            text: "Current Prophet Mentions Compared with Other Figures"
          },
          legend: {
            display: true,
            position: "top"
          },
          tooltip: {
            filter(tooltipItem) {
              return Number(tooltipItem.parsed?.y ?? 0) > 0;
            },
            callbacks: {
              title(items) {
                if (!items.length) return "";
                return monthYearForConference(items[0].dataIndex);
              },
              afterBody(items) {
                if (!items.length) return "";
                const conference = conferences[items[0].dataIndex];
                const current = currentProphetForConference(conference.sampleTalk);
                return current ? `Church President: ${current.name}` : "";
              }
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: "Conference" },
            ticks: {
              autoSkip: true,
              maxRotation: 60,
              minRotation: 0,
              maxTicksLimit: 24
            }
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: "Number of Mentions" }
          }
        },
        interaction: {
          intersect: false,
          mode: "index"
        }
      }
    });

    const select = document.getElementById("comparison-select");
    const details = document.getElementById("comparison-details");
    const imageContainer = document.getElementById("comparison-image-container");
    const imageElement = document.getElementById("comparison-image");

    select.addEventListener("change", function() {
      const key = this.value;

      // Current Prophet is always dataset 0. Remove any prior comparison.
      chart.data.datasets = [currentDataset];

      if (!key) {
        imageContainer.style.display = "none";
        imageElement.src = "";
        imageElement.alt = "";

        details.innerHTML = `
          <p>The current prophet line is always shown.</p>
          <p>Select a comparison above to add another area.</p>
        `;
        chart.update();
        return;
      }

      const comparison = comparisonDefinitions.find(item => item.key === key);
      if (!comparison) return;

      chart.data.datasets.push({
        label: comparison.name,
        data: conferenceLabels.map(id => comparisonMentions[key]?.[id] || 0),
        borderColor: comparison.color,
        backgroundColor: comparison.color.replace("rgb", "rgba").replace(")", ", 0.18)"),
        borderWidth: 3,
        fill: "origin",
        tension: 0.25,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHitRadius: 8,
        spanGaps: true
      });

      if (comparison.image) {
        imageElement.src = comparison.image;
        imageElement.alt = comparison.name;
        imageElement.style.objectPosition = comparison.crop_top_half ? "center top" : "center center";
        imageElement.style.transform = comparison.crop_top_half ? "scale(1.00)" : "none";
        imageContainer.style.display = "block";
      } else {
        imageContainer.style.display = "none";
        imageElement.src = "";
        imageElement.alt = "";
        imageElement.style.transform = "none";
      }

      details.innerHTML = `
        <div style="font-weight: bold; font-size: 14px; color: #333; margin-bottom: 8px;">${comparison.name}</div>
        <div><strong>Search Terms:</strong><br>${comparison.search_names.join("<br>")}</div>
      `;

      chart.update();
    });
  }

  async function initializeComparisonChart() {
    const source = window.prophetComparisonSource;
    if (!source) return;

    await loadWikipediaComparisonImages(source.comparisonDefinitions);
    buildComparisonChart();
  }

  if (window.prophetComparisonSource) {
    initializeComparisonChart();
  } else {
    window.addEventListener("prophetSourceReady", initializeComparisonChart, { once: true });
  }
});
