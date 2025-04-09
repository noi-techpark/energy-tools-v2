// SPDX-FileCopyrightText: 2025 2025 2024 NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import parameters from "../assets/parameters.json"

export default {
  mapStatus(string) {
    const roomList = [
      "Seminar 1",
      "Seminar 2",
      "Seminar 3",
      "Seminar 4",
      "Seminar Area",
      "Foyer",
      "Crane Hall",
    ];
    for (let i = 0; i < roomList.length; i++) {
      let roomRegex = new RegExp(".*" + roomList[i] + ".*", "i");
      if (roomRegex.test(string)) {
        return roomList[i];
      }
    }
    return "NO MATCH";
  },  
  getDateFormatted(dateString, hasTime) {
    const date = new Date(dateString);
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    if(hasTime) {
      const hours = String(date.getHours()).padStart(2, "0");
      const minutes = String(date.getMinutes()).padStart(2, "0");
      return `${year}-${month}-${day} ${hours}:${minutes}`;
    } else {
      return `${year}-${month}-${day}`;
    }

    
  },
  async getData(startDate, endDate) {
    const baseUrl = "https://tourism.api.opendatahub.com/v1/EventShort";

    const params = new URLSearchParams({
      pagenumber: "1",
      startdate: this.getDateFormatted(startDate, true),
      enddate: this.getDateFormatted(endDate, true),
      eventlocation: "NOI",
      active: "true",
      sortorder: "ASC",
      optimizedates: "true",
      removenullvalues: "true",
      source: "EBMS"
    });

    const url = `${baseUrl}?${params.toString()}`;

    const events = [];

    const fetch_page = async (url) => {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Response status: ${response.status}`);
      }

      const json = await response.json();
      if (json.Items && json.Items.length > 0) {
        events.push(...json.Items);
      }
      
      if (json.NextPage) {
        await fetch_page(json.NextPage)
      } 
    }

    try {
      await fetch_page(url);
      return events;
    } catch (error) {
      console.error("Error fetching data:", error.message);
      return []
    }
  },
  async getSensorData(dataType, sensorName) {
    const baseUrl = `https://mobility.api.opendatahub.testingmachine.eu/v2/flat%2Cnode/IndoorStation/${dataType}/latest`;

    const params = new URLSearchParams({
      limit: "1",
      offset: "0",
      where: `sname.eq.${sensorName}`,
      shownull: "false",
      distinct: "true",
      timezone: "+1",
    });

    const url = `${baseUrl}?${params.toString()}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Response status: ${response.status}`);
      }

      const json = await response.json();
      return json; // Return the data
    } catch (error) {
      console.error(error.message);
    }
  },
  createEvent(start, end, event, roomName) {
    if(this.hasMidnight(end)) {
      end = this.handleMidnightEnd(end)
    }
    const mainEvent = {
      start: this.getDateFormatted(start, true),
      end: this.getDateFormatted(end, true),
      title: event.EventTitle.en,
      fullTitle: event.EventTitle.en,
      class: "event",
      split: roomName,
      company: event.CompanyName,
      contactFirstName: event.ContactFirstName,
      contactLastName: event.ContactLastName,
      contactPhone: event.ContactPhone,
      contactCell: event.ContactCell,
      contactEmail: event.ContactEmail
    }
    return mainEvent;
  },
  scrollToCurrentTime() {
    const now = document.getElementsByClassName("vuecal__now-line")[0]
    now.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  },
  getReadableDate(dateString) {
    const months = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
    ];

    const date = new Date(dateString);
    
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2);
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");

    return `${day} ${months[month-1]} ${year} at ${hours}:${minutes}`;
  },
  formatRoomName(roomName) {
    // check if the last character is a number (Seminar1 should become Seminar 1)
    if(!isNaN(roomName[roomName.length-1])) {
      roomName = roomName.slice(0, roomName.length - 1) + " " + roomName[roomName.length - 1];
    }
    return roomName
  },
  sortEventsByRoom(events) {
    let eventsByRoom = {
      Seminar1: [],
      Seminar2: [],
      Seminar3: [],
      Seminar4: [],
      Foyer: [],
      CraneHall: [],
    }
    for(let i = 0; i < events.length; i++) {
      let currEvent = events[i]
      let eventRoom = currEvent.split.replace(/\s+/g, '');
      if(eventsByRoom[eventRoom]) {
        eventsByRoom[eventRoom].push(currEvent)
      }
    }
    return eventsByRoom;
  },
  getTimeDiff(firstDate, secondDate) {
    let timeDiff = new Date(firstDate) - new Date(secondDate);
    timeDiff = timeDiff / (1000 * 60)
    return timeDiff
  },
  setHeatingStart(event, room) {
    let heatingStart = new Date(event.start)
    heatingStart.setMinutes(heatingStart.getMinutes() + parameters[room].heatingStart);
    return heatingStart;
  },
  handleMidnightEnd(date) {
    let newDate = new Date(date);
    newDate.setMinutes(59);
    newDate.setHours(23);
    return this.getDateFormatted(newDate, true);
  },
  hasMidnight(date) {
    date = this.getDateFormatted(new Date(date), true)
    return /\b00:00\b/.test(date)
  },
  createRoomHeatingEvents(events) {

    let heatingEvents = []

    // the events are alerady sorted, due to the fetch request structure
    for(let i = 0; i < events.length; i++) {

      let currEvent = events[i];

      //the heating for the event starts 1 hour before the event
      let heatingStart = this.setHeatingStart(currEvent, currEvent.split);

      let heating = {
        start: this.getDateFormatted(heatingStart, true),
        end: currEvent.end,
        class: 'heating',
        split: currEvent.split
      };

      if(events[i+1]) {

        let nextEvent = events[i+1];

        // Calculate time difference between the events
        let timeDiff = this.getTimeDiff(nextEvent.start, currEvent.end);

        // create a shared heating event when the event are very close
        if (timeDiff <= parameters["MinuteDiff"] && timeDiff >= 0) {
          heating.end = nextEvent.end
        }
      }

      // handle special case of 00:00
      if(this.hasMidnight(heating.end)) {
        heating.end = this.handleMidnightEnd(heating.end);
      }
      heatingEvents.push(heating);
    }
    return heatingEvents
  },
  createTooltips() {

    const events = document.querySelectorAll(".vuecal__event");
  
    events.forEach(function(currEvent) {
  
      currEvent.addEventListener("mouseover", function (event) {

        const tooltipText = currEvent.classList.contains("event") ? currEvent.innerText: currEvent.textContent;
    
        const tooltip = document.createElement('div');
        tooltip.classList.add('tooltip');
        tooltip.textContent = tooltipText;
    
        document.body.appendChild(tooltip);
    
        tooltip.style.position = 'absolute';
        
        // Update position of the tooltip based on mouse movement
        function onMouseMove(e) {
            tooltip.style.left = `${e.pageX + 3}px`;
            tooltip.style.top = `${e.pageY - 30}px`;
        }
    
        document.addEventListener('mousemove', onMouseMove);

        currEvent.addEventListener('mouseleave', function () {
            tooltip.remove();
            document.removeEventListener('mousemove', onMouseMove);
        });
      });
    });    
  }
}