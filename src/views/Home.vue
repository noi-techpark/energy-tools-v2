<!--
SPDX-FileCopyrightText: 2025 2025 2024 NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
    <v-container fluid>
      <v-row height="100%">
        <!-- Small Calendar - Date Picker -->
        <v-col md="3" class="d-flex align-center full-height-col">
          <div class="small-cal-container">
            <vue-cal
              class="vuecal--date-picker"
              xsmall
              :time="false"
              hide-view-selector
              active-view="month"
              :disable-views="['years', 'year', 'week', 'day']"
              @cell-focus="selectedDate = $event"
              today-button
              style="width: 100%; height: 100%;">
            </vue-cal>
            <div>
              <img src="../assets/img/NOI_2_BK.jpg" width="100%">
            </div>
          </div>
        </v-col>
  
        <!-- Big Calendar -->
        <v-col cols="12" md="9">
          <div class="big-cal-container">
            <vue-cal 
              class="" 
              :disable-views="['years', 'year', 'week', 'month']"
              :time-step="60"
              active-view="day"
              today-button
              hide-view-selector
              :split-days="daySplits"
              sticky-split-labels
              :selected-date="selectedDate"
              :events="events"
              @view-change="onViewChange"
              watchRealTime
              @cell-click="handleCellClick"
              :on-event-click="onEventClick"
              overlapsPerTimeStep
              style="height: 90vh"
              >
              <!--Room Labels-->
              <template #split-label="{ split }">
                <strong><a :href="'#/' + split.label.replace(/ /g, '')">{{ split.label }}</a></strong>
              </template>
              <!-- Custom Today Button -->
              <template #today-button>
                <v-tooltip>
                  <template #activator="{ on }">
                    <v-btn v-on="on">
                      <span>Today</span>
                    </v-btn>
                  </template>
                </v-tooltip>
              </template>
            </vue-cal>
            <!-- <a href="#/room">Go to room</a> -->
            <!--Dialog window-->
            <EventInfo 
              :showDialog="showDialog"
              :event="selectedEvent"  
              v-model="showDialog"
              @update:showDialog="showDialog = $event">
            </EventInfo>
          </div>
        </v-col>
      </v-row>
    </v-container>
</template>
  
<script>
import EventInfo from "../components/EventInfo.vue"
import methods from "../assets/methods.js"

  export default {
    components: {
      EventInfo
    },
    data() {
      return {
        showDialog: false,
        selectedEvent: {},
        currDate: new Date(),
        selectedDate: new Date(),
        daySplits: [
          {id:"Seminar 1", label: 'Seminar 1'},
          {id:"Seminar 2", label:'Seminar 2'},
          {id:"Seminar 3", label: 'Seminar 3'},
          {id:"Seminar 4", label: 'Seminar 4'},
          {id:"Foyer", label: 'Foyer'},
          {id:"Crane Hall", label: 'Crane Hall'}
        ],
        events: [],
      };
    },
    async mounted() {
      this.loadEvents();
      methods.scrollToCurrentTime();
    },
    methods: {
      async loadEvents() {
        // Make sure the events list is empty
        this.events = [];

        // Get the start and end of the currently selected date
        const startDate = new Date(this.selectedDate);
        startDate.setHours(0, 0, 0, 0);
        const endDate = new Date(this.selectedDate);
        endDate.setHours(23, 59, 59, 999);

        const fetchedEvents = await methods.getData(startDate, endDate);
        
        if (fetchedEvents) {
          fetchedEvents.forEach(event => {
            if(event.RoomBooked) {
              event.RoomBooked.forEach(room => {
              //filter out the wrong dates
              if(new Date(room.StartDate) >= startDate && new Date(room.EndDate) <= endDate) {
                // get the start and end of the current event
                const eventStart = new Date(room.StartDate);
                const eventEnd = new Date(room.EndDate);

                // Check special case Seminar 1+2
                if (room.SpaceDescRoomMapping == "Seminar 1+2") {
                  const event1 = methods.createEvent(eventStart, eventEnd, event, "Seminar 1");
                  this.events.push(event1);
                  const event2 = methods.createEvent(eventStart, eventEnd, event, "Seminar 2");
                  this.events.push(event2);
                } else {
                  const roomName = methods.mapStatus(room.SpaceDesc);
                  if(roomName != "NO MATCH") {
                    // Create the main event
                    const mainEvent = methods.createEvent(eventStart, eventEnd, event, roomName);
                    this.events.push(mainEvent)
                  }
                }
              }
            });
            }
          });
          const heatingEvents = this.createHeatingEvents();
          this.events.push(...heatingEvents)
          console.log("final events: ", this.events)
        }
      },
      async onViewChange(date) {
        this.selectedDate = date.startDate;
        this.loadEvents();
      },
      onEventClick(event, e) {
        this.selectedEvent = event;
        this.showDialog = true;
      },
      createHeatingEvents() {
        let heatingEvents = []
        const eventsByRoom = methods.sortEventsByRoom(this.events);

        // Check all rooms for their events
        for (let roomName in eventsByRoom) {
          let events = eventsByRoom[roomName];

          //check if there are events in this room
          if(events.length > 0) {
            let roomHeatingEvents = methods.createRoomHeatingEvents(events);
            heatingEvents.push(...roomHeatingEvents)
          }
        }
        return heatingEvents;
      }
    }
  }
</script>
