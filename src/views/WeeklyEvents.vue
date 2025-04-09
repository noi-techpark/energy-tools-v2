<!--
SPDX-FileCopyrightText: 2025 2025 2024 NOI Techpark <digital@noi.bz.it>

SPDX-License-Identifier: AGPL-3.0-or-later
-->

<template>
    <v-container fluid>
      <!--Room name-->
      <v-row class="title-row">
        <div>
          <h2 class="roomTitle">{{ roomName }}</h2>
          <p>{{ heatingStart }}</p>
        </div>
      </v-row>
      <v-row>
        <!-- Big Calendar -->
        <v-col class ="calendar-col" cols="12" md="12">
          <div class="big-cal-container">
            <vue-cal 
              class="" 
              :disable-views="['years', 'year', 'day', 'month']"
              :time-step="60"
              active-view="week"
              today-button
              hide-view-selector
              :selected-date="selectedDate"
              :events="events"
              @view-change="onViewChange"
              @ready="onReady"
              watchRealTime
              @cell-click="handleCellClick"
              :on-event-click="onEventClick"
              overlapsPerTimeStep
              style="height: 85vh"
              >
              <!-- Custom Today Button -->
              <template #today-button>
                <v-tooltip>
                  <template #activator="{ on }">
                    <v-btn v-on="on" class="custom-today">
                      <span>Today</span>
                    </v-btn>
                  </template>
                </v-tooltip>
              </template>
            </vue-cal>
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
import parameters from "../assets/parameters.json"

  export default {
    components: {
      EventInfo
    },
    data() {
      return {
        roomName: {},
        selectedEvent: {},
        showDialog: false,
        currDate: new Date(),
        selectedDate: new Date(),
        events: [],
        heatingStart: "",
      };
    },
    async mounted() {
      this.roomName = (window.location.hash).replace('#/', '')
      this.roomName = methods.formatRoomName(this.roomName)
      this.getHeatingStart();
      methods.scrollToCurrentTime();
    },
    methods: {
      async loadRoomEvents() {
        this.events = [];

        const fetchedEvents = await methods.getData(this.startDate, this.endDate);
        if (fetchedEvents) {
          fetchedEvents.forEach(event => {
            if (event.RoomBooked) {
              event.RoomBooked.forEach(room => {
                const roomName = room.SpaceDescRoomMapping;

                const eventStart = new Date(room.StartDate);
                const eventEnd = new Date(room.EndDate);

                // Filter only the events for the current room
                if (roomName == this.roomName) {
                  const mainEvent = methods.createEvent(eventStart, eventEnd, event, roomName);
                  this.events.push(mainEvent);
                }

                // Check special case Seminar 1+2
                if (roomName == "Seminar 1+2") {
                  if (this.roomName == "Seminar 1") {
                    const event1 = methods.createEvent(eventStart, eventEnd, event, room);
                    this.events.push(event1);
                  } else if (roomName == "Seminar 2") {
                    const event2 = methods.createEvent(eventStart, eventEnd, event, room);
                    this.events.push(event2);
                  }
                }
              });
            }
          });
        }
        this.events = this.events.flat();
        let heatingEvents = methods.createRoomHeatingEvents(this.events);
        this.events.push(...heatingEvents);
      },
      async onReady(data) {
        //set the start and end date of the current week
        this.startDate = data.startDate;
        this.endDate = data.endDate;
        await this.loadRoomEvents();
        methods.createTooltips();
      },
      async onViewChange(data) {
        //set the start and end date of the current week
        this.startDate = data.startDate;
        this.endDate = data.endDate;
        // Get the start and end of the currently selected date
        this.selectedDate = data.startDate;
        //Get the right events for this week
        this.loadRoomEvents();
      },
      onEventClick(event, e) {
        this.selectedEvent = event;
        this.showDialog = true;
      },
      getHeatingStart() {
        let heatingStart = (parameters[this.roomName].heatingStart);
        if(heatingStart < 0) {
          heatingStart *= -1;
          this.heatingStart = "The heating in this room will be turned on " + heatingStart.toString() + " minutes before the event starts"
        } else if (heatingStart == 0){
          "The heating in this room be turned on at the same time as the event"
        } else {
          this.heatingStart = "The heating in this room be turned on " + heatingStart.toString() + " minutes after the event starts"
        }
      }
    }
  }
</script>

<style scoped>
.roomTitle {
    text-align: center;
}

.titleRow {
    justify-content: center;
    justify-items: center;
}

.calendar-col {
  padding:0 !important;
}
</style>