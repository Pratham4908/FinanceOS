import {useMemo, useState} from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {Ionicons} from "@expo/vector-icons";
import {router} from "expo-router";
import {useSafeAreaInsets} from "react-native-safe-area-context";

import {ThemeColors, useTheme} from "@/constants/theme";
import {formatINR} from "@/lib/finance";
import {nextOccurrence} from "@/lib/recurring";
import {useFinanceStore} from "@/lib/store";

type CalendarEvent = {
  id:string;
  date:string;
  title:string;
  subtitle:string;
  amount?:number;
  kind:
    | "income"
    | "expense"
    | "goal"
    | "investment"
    | "alert";
  icon:string;
};

function monthStart(date:Date){
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );
}

function monthEnd(date:Date){
  return new Date(
    date.getFullYear(),
    date.getMonth()+1,
    0
  );
}

function sameDay(a:Date,b:Date){
  return (
    a.getFullYear()===b.getFullYear() &&
    a.getMonth()===b.getMonth() &&
    a.getDate()===b.getDate()
  );
}

function dateKey(value:string|Date){
  const d=value instanceof Date
    ? value
    : new Date(value);

  return [
    d.getFullYear(),
    String(d.getMonth()+1).padStart(2,"0"),
    String(d.getDate()).padStart(2,"0")
  ].join("-");
}

function eventIcon(kind:CalendarEvent["kind"]){
  if(kind==="income")return "arrow-down-circle-outline";
  if(kind==="expense")return "arrow-up-circle-outline";
  if(kind==="goal")return "flag-outline";
  if(kind==="investment")return "trending-up-outline";
  return "notifications-outline";
}

function eventColor(kind:CalendarEvent["kind"], palette: ThemeColors){
  if(kind==="income")return palette.primary;
  if(kind==="expense")return palette.red;
  if(kind==="goal")return palette.gold;
  if(kind==="investment")return palette.green;
  return palette.secondary;
}

export default function Calendar(){
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const {
    recurring,
    goals,
    holdings,
    investmentTransactions,
    alerts,
    hideBalances
  }=useFinanceStore();
  const mask=(v:number)=>hideBalances?"••••••":formatINR(v);

  const [cursor,setCursor]=useState(
    new Date()
  );

  const [selected,setSelected]=useState<Date|null>(
    null
  );

  const [selectedEvent,setSelectedEvent]=
    useState<CalendarEvent|null>(null);

  const first=monthStart(cursor);
  const last=monthEnd(cursor);
  const monthWindowEnd=useMemo(
    ()=>new Date(last.getFullYear(),last.getMonth(),last.getDate(),23,59,59,999),
    [last]
  );

  const events=useMemo<CalendarEvent[]>(()=>{

    const result:CalendarEvent[]=[];
    const holdingMap=new Map(holdings.map(h=>[h.id,h]));

    /*
     * Projected recurring income / expenses within the visible calendar month
     */
    recurring
      .filter(r=>r.active)
      .forEach(r=>{
        let cur=new Date(r.nextRun);
        if(Number.isNaN(cur.getTime()))return;
        let guard=0;
        while(cur<=monthWindowEnd && guard<64){
          if(cur>=first){
            const occurrenceIso=cur.toISOString();
            result.push({
              id:`recurring_${r.id}_${occurrenceIso}`,
              date:occurrenceIso,
              title:r.name,
              subtitle:
                `${r.type==="income"?"Income":"Expense"} · ${r.category}`,
              amount:r.amount,
              kind:
                r.type==="income"
                  ?"income"
                  :"expense",
              icon:eventIcon(
                r.type==="income"
                  ?"income"
                  :"expense"
              )
            });
          }
          const nextDate=new Date(nextOccurrence(r,cur));
          if(Number.isNaN(nextDate.getTime())||nextDate<=cur)break;
          cur=nextDate;
          guard++;
        }
      });

    /*
     * Goal deadlines
     */
    goals
      .filter(g=>!!g.deadline)
      .forEach(g=>{

        result.push({
          id:`goal_${g.id}`,
          date:g.deadline!,
          title:g.name,
          subtitle:"Goal deadline",
          amount:g.target,
          kind:"goal",
          icon:eventIcon("goal")
        });

      });

    /*
     * Investment transactions
     */
    investmentTransactions
      .forEach(t=>{
        const holding=holdingMap.get(t.holdingId);
        const label=holding?`${holding.symbol} · ${holding.name}`:t.holdingId;

        result.push({
          id:`investment_${t.id}`,
          date:t.date,
          title:
            t.type.charAt(0).toUpperCase()+
            t.type.slice(1),
          subtitle:
            `Investment · ${label}`,
          amount:
            t.quantity*t.price,
          kind:"investment",
          icon:eventIcon("investment")
        });

      });

    /*
     * Alerts
     */
    alerts
      .forEach(a=>{

        result.push({
          id:`alert_${a.id}`,
          date:a.createdAt,
          title:a.title,
          subtitle:a.message,
          kind:"alert",
          icon:eventIcon("alert")
        });

      });

    return result.sort(
      (a,b)=>
        +new Date(a.date)-
        +new Date(b.date)
    );

  },[
    recurring,
    goals,
    holdings,
    investmentTransactions,
    alerts,
    first,
    monthWindowEnd
  ]);

  const days=useMemo(()=>{

    const startDay=first.getDay();

    /*
     * Monday-first calendar.
     */
    const mondayOffset=
      startDay===0
        ?6
        :startDay-1;

    const grid:Date[]=[];

    for(let i=mondayOffset;i>0;i--){
      grid.push(
        new Date(
          first.getFullYear(),
          first.getMonth(),
          1-i
        )
      );
    }

    for(
      let d=1;
      d<=last.getDate();
      d++
    ){
      grid.push(
        new Date(
          first.getFullYear(),
          first.getMonth(),
          d
        )
      );
    }

    while(grid.length%7!==0){
      const lastDay=
        grid[grid.length-1];

      grid.push(
        new Date(
          lastDay.getFullYear(),
          lastDay.getMonth(),
          lastDay.getDate()+1
        )
      );
    }

    return grid;

  },[
    cursor
  ]);

  const eventsForDay=(day:Date)=>
    events.filter(
      e=>sameDay(
        new Date(e.date),
        day
      )
    );

  const selectedEvents=selected
    ? eventsForDay(selected)
    : [];

  const monthIncome=events
    .filter(e=>
      e.kind==="income" &&
      new Date(e.date)>=first &&
      new Date(e.date)<=last
    )
    .reduce(
      (sum,e)=>sum+(e.amount||0),
      0
    );

  const monthExpense=events
    .filter(e=>
      e.kind==="expense" &&
      new Date(e.date)>=first &&
      new Date(e.date)<=last
    )
    .reduce(
      (sum,e)=>sum+(e.amount||0),
      0
    );

  const changeMonth=(delta:number)=>{
    setCursor(
      new Date(
        cursor.getFullYear(),
        cursor.getMonth()+delta,
        1
      )
    );
    setSelected(null);
  };

  const monthName=cursor.toLocaleDateString(
    "en-IN",
    {
      month:"long",
      year:"numeric"
    }
  );

  return(
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 60,
          },
        ]}
      >
      <View style={s.topNav}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerIconSmall}>
          <Ionicons name="calendar-outline" size={20} color={colors.primary} />
        </View>
      </View>

      {/* HEADER */}

      <View style={s.header}>

        <View style={{ flex: 1, marginRight: 10 }}>
          <Text style={s.kicker}>
            FINANCE CALENDAR
          </Text>

          <Text style={s.title}>
            Financial Calendar
          </Text>

          <Text style={s.sub}>
            See your financial future at a glance.
          </Text>
        </View>

          <Pressable
            style={s.todayButton}
            onPress={()=>{
              setCursor(new Date());
              setSelected(new Date());
            }}
          >
            <Text style={s.todayText}>
              Today
            </Text>
          </Pressable>

        </View>

        {/* MONTH NAVIGATION */}

        <View style={s.monthHeader}>

          <Pressable
            style={s.nav}
            onPress={()=>changeMonth(-1)}
          >
            <Ionicons
              name="chevron-back"
              size={20}
              color={colors.text}
            />
          </Pressable>

          <Text style={s.monthTitle}>
            {monthName}
          </Text>

          <Pressable
            style={s.nav}
            onPress={()=>changeMonth(1)}
          >
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.text}
            />
          </Pressable>

        </View>

        {/* MONTH SUMMARY */}

        <View style={s.summary}>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              EXPECTED INCOME
            </Text>

            <Text
              style={[
                s.summaryValue,
                {color:colors.primary}
              ]}
            >
              {mask(monthIncome)}
            </Text>
          </View>

          <View style={s.summaryCard}>
            <Text style={s.summaryLabel}>
              EXPECTED EXPENSES
            </Text>

            <Text
              style={[
                s.summaryValue,
                {color:colors.red}
              ]}
            >
              {mask(monthExpense)}
            </Text>
          </View>

        </View>

        {/* CALENDAR */}

        <View style={s.calendar}>

          <View style={s.weekHeader}>

            {[
              "MON",
              "TUE",
              "WED",
              "THU",
              "FRI",
              "SAT",
              "SUN"
            ].map(day=>(
              <Text
                key={day}
                style={s.weekDay}
              >
                {day}
              </Text>
            ))}

          </View>

          <View style={s.grid}>

            {days.map(day=>{

              const dayEvents=
                eventsForDay(day);

              const inMonth=
                day.getMonth()===
                cursor.getMonth();

              const today=
                sameDay(
                  day,
                  new Date()
                );

              const selectedDay=
                selected &&
                sameDay(day,selected);

              return(
                <Pressable
                  key={dateKey(day)}
                  style={[
                    s.day,
                    !inMonth&&s.otherMonth,
                    selectedDay&&s.selectedDay
                  ]}
                  onPress={()=>{
                    setSelected(day);
                  }}
                >

                  <View
                    style={[
                      s.dayNumber,
                      today&&s.todayCircle
                    ]}
                  >
                    <Text
                      style={[
                        s.dayNumberText,
                        today&&s.todayTextCircle
                      ]}
                    >
                      {day.getDate()}
                    </Text>
                  </View>

                  <View style={s.eventDots}>

                    {dayEvents
                      .slice(0,3)
                      .map(event=>(
                        <View
                          key={event.id}
                          style={[
                            s.dot,
                            {
                              backgroundColor:
                                eventColor(
                                  event.kind,
                                  colors
                                )
                            }
                          ]}
                        />
                      ))
                    }

                  </View>

                  {dayEvents.length>3&&(
                    <Text style={s.more}>
                      +{dayEvents.length-3}
                    </Text>
                  )}

                </Pressable>
              );

            })}

          </View>

        </View>

        {/* LEGEND */}

        <View style={s.legend}>

          {[
            ["income","Income"],
            ["expense","Expense"],
            ["goal","Goal"],
            ["investment","Investment"]
          ].map(([kind,label])=>(
            <View
              style={s.legendItem}
              key={kind}
            >
              <View
                style={[
                  s.dot,
                  {
                    backgroundColor:
                      eventColor(
                        kind as CalendarEvent["kind"],
                        colors
                      )
                  }
                ]}
              />

              <Text style={s.legendText}>
                {label}
              </Text>
            </View>
          ))}

        </View>

        {/* SELECTED DAY */}

        {selected&&(

          <View style={s.dayPanel}>

            <View style={s.panelHeader}>

              <View>
                <Text style={s.panelKicker}>
                  SELECTED DAY
                </Text>

                <Text style={s.panelTitle}>
                  {selected.toLocaleDateString(
                    "en-IN",
                    {
                      weekday:"long",
                      day:"numeric",
                      month:"long"
                    }
                  )}
                </Text>
              </View>

              <Text style={s.eventCount}>
                {selectedEvents.length}
              </Text>

            </View>

            {!selectedEvents.length&&(
              <View style={s.empty}>

                <Ionicons
                  name="calendar-outline"
                  size={30}
                  color={colors.primary}
                />

                <Text style={s.emptyTitle}>
                  Nothing scheduled
                </Text>

                <Text style={s.emptyText}>
                  No financial events are currently
                  scheduled for this day.
                </Text>

              </View>
            )}

            {selectedEvents.map(event=>(
              <Pressable
                key={event.id}
                style={s.event}
                onPress={()=>{
                  setSelectedEvent(event);
                }}
              >

                <View
                  style={[
                    s.eventIcon,
                    {
                      backgroundColor:
                        `${eventColor(event.kind, colors)}18`
                    }
                  ]}
                >
                  <Ionicons
                    name={event.icon as any}
                    size={20}
                    color={eventColor(event.kind, colors)}
                  />
                </View>

                <View style={s.eventBody}>

                  <Text style={s.eventTitle}>
                    {event.title}
                  </Text>

                  <Text style={s.eventSubtitle}>
                    {event.subtitle}
                  </Text>

                </View>

                {event.amount!==undefined&&(
                  <Text
                    style={[
                      s.eventAmount,
                      {
                        color:
                          event.kind==="expense"
                            ?colors.red
                            :colors.text
                      }
                    ]}
                  >
                    {formatINR(event.amount)}
                  </Text>
                )}

              </Pressable>
            ))}

          </View>

        )}

      </ScrollView>

      {/* EVENT DETAIL */}

      <Modal
        visible={!!selectedEvent}
        transparent
        animationType="slide"
        onRequestClose={()=>
          setSelectedEvent(null)
        }
      >

        <View style={s.modalBackdrop}>

          <View style={s.modal}>

            <View style={s.modalHandle}/>

            <Pressable
              style={s.close}
              onPress={()=>
                setSelectedEvent(null)
              }
            >
              <Ionicons
                name="close"
                size={23}
                color={colors.secondary}
              />
            </Pressable>

            {selectedEvent&&(
              <>
                <View
                  style={[
                    s.modalIcon,
                    {
                      backgroundColor:
                        `${eventColor(selectedEvent.kind, colors)}18`
                    }
                  ]}
                >
                  <Ionicons
                    name={selectedEvent.icon as any}
                    size={28}
                    color={eventColor(selectedEvent.kind, colors)}
                  />
                </View>

                <Text style={s.modalTitle}>
                  {selectedEvent.title}
                </Text>

                <Text style={s.modalSubtitle}>
                  {selectedEvent.subtitle}
                </Text>

                <Text style={s.modalDate}>
                  {new Date(
                    selectedEvent.date
                  ).toLocaleString(
                    "en-IN",
                    {
                      dateStyle:"full",
                      timeStyle:"short"
                    }
                  )}
                </Text>

                {selectedEvent.amount!==undefined&&(
                  <Text
                    style={[
                      s.modalAmount,
                      {
                        color: eventColor(selectedEvent.kind, colors)
                      }
                    ]}
                  >
                    {formatINR(
                      selectedEvent.amount
                    )}
                  </Text>
                )}

                <Pressable
                  style={s.modalButton}
                  onPress={()=>
                    setSelectedEvent(null)
                  }
                >
                  <Text style={s.modalButtonText}>
                    Done
                  </Text>
                </Pressable>
              </>
            )}

          </View>

        </View>

      </Modal>

    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({

  screen:{
    flex:1,
    backgroundColor:colors.background
  },

  content:{
    padding:20,
    maxWidth:800,
    width:"100%",
    alignSelf:"center",
  },

  topNav:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:16,
  },

  backBtn:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center",
  },

  headerIconSmall:{
    width:42,
    height:42,
    borderRadius:14,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center",
  },

  header:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"flex-start"
  },

  kicker:{
    fontSize:10,
    fontWeight:"900",
    letterSpacing:1.3,
    color:colors.primary
  },

  title:{
    fontSize:30,
    fontWeight:"900",
    color:colors.text,
    marginTop:3
  },

  sub:{
    fontSize:13,
    color:colors.secondary,
    marginTop:4
  },

  todayButton:{
    paddingHorizontal:13,
    paddingVertical:9,
    borderRadius:12,
    backgroundColor:colors.lightBlue
  },

  todayText:{
    color:colors.primary,
    fontWeight:"900",
    fontSize:12
  },

  monthHeader:{
    marginTop:24,
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between"
  },

  nav:{
    width:42,
    height:42,
    borderRadius:13,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    alignItems:"center",
    justifyContent:"center"
  },

  monthTitle:{
    fontSize:20,
    fontWeight:"900",
    color:colors.text
  },

  summary:{
    flexDirection:"row",
    gap:9,
    marginTop:14,
    marginBottom:14
  },

  summaryCard:{
    flex:1,
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:17,
    padding:15
  },

  summaryLabel:{
    fontSize:9,
    fontWeight:"900",
    color:colors.secondary,
    letterSpacing:.5
  },

  summaryValue:{
    fontSize:17,
    fontWeight:"900",
    marginTop:7
  },

  calendar:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:20,
    padding:10
  },

  weekHeader:{
    flexDirection:"row",
    marginBottom:4
  },

  weekDay:{
    flex:1,
    textAlign:"center",
    fontSize:8,
    fontWeight:"900",
    color:colors.muted
  },

  grid:{
    flexDirection:"row",
    flexWrap:"wrap"
  },

  day:{
    width:"14.2857%",
    height:62,
    alignItems:"center",
    paddingTop:5,
    borderRadius:12
  },

  otherMonth:{
    opacity:.3
  },

  selectedDay:{
    backgroundColor:colors.lightBlue
  },

  dayNumber:{
    width:28,
    height:28,
    borderRadius:14,
    alignItems:"center",
    justifyContent:"center"
  },

  todayCircle:{
    backgroundColor:colors.primary
  },

  dayNumberText:{
    fontSize:12,
    fontWeight:"800",
    color:colors.text
  },

  todayTextCircle:{
    color:colors.onPrimary
  },

  eventDots:{
    flexDirection:"row",
    gap:3,
    marginTop:4
  },

  dot:{
    width:6,
    height:6,
    borderRadius:3
  },

  more:{
    fontSize:7,
    fontWeight:"800",
    color:colors.secondary,
    marginTop:2
  },

  legend:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:15,
    marginTop:12,
    paddingHorizontal:4
  },

  legendItem:{
    flexDirection:"row",
    alignItems:"center",
    gap:5
  },

  legendText:{
    fontSize:10,
    color:colors.secondary,
    fontWeight:"700"
  },

  dayPanel:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderRadius:20,
    padding:16,
    marginTop:14
  },

  panelHeader:{
    flexDirection:"row",
    alignItems:"center",
    justifyContent:"space-between",
    marginBottom:12
  },

  panelKicker:{
    fontSize:9,
    fontWeight:"900",
    letterSpacing:1,
    color:colors.primary
  },

  panelTitle:{
    fontSize:18,
    fontWeight:"900",
    color:colors.text,
    marginTop:3
  },

  eventCount:{
    width:32,
    height:32,
    borderRadius:16,
    backgroundColor:colors.lightBlue,
    color:colors.primary,
    textAlign:"center",
    lineHeight:32,
    fontWeight:"900"
  },

  empty:{
    alignItems:"center",
    paddingVertical:25
  },

  emptyTitle:{
    fontSize:15,
    fontWeight:"900",
    color:colors.text,
    marginTop:8
  },

  emptyText:{
    textAlign:"center",
    color:colors.secondary,
    fontSize:11,
    lineHeight:16,
    marginTop:4
  },

  event:{
    flexDirection:"row",
    alignItems:"center",
    paddingVertical:11,
    borderTopWidth:1,
    borderTopColor:colors.border
  },

  eventIcon:{
    width:42,
    height:42,
    borderRadius:13,
    alignItems:"center",
    justifyContent:"center",
    marginRight:11
  },

  eventBody:{
    flex:1
  },

  eventTitle:{
    fontSize:13,
    fontWeight:"900",
    color:colors.text
  },

  eventSubtitle:{
    fontSize:10,
    color:colors.secondary,
    marginTop:3
  },

  eventAmount:{
    fontSize:12,
    fontWeight:"900",
    marginLeft:8
  },

  modalBackdrop:{
    flex:1,
    backgroundColor:"rgba(0,0,0,.35)",
    justifyContent:"flex-end"
  },

  modal:{
    backgroundColor:colors.card,
    borderWidth:1,
    borderColor:colors.border,
    borderTopLeftRadius:28,
    borderTopRightRadius:28,
    padding:22,
    paddingBottom:35
  },

  modalHandle:{
    width:40,
    height:4,
    borderRadius:2,
    backgroundColor:colors.border,
    alignSelf:"center",
    marginBottom:15
  },

  close:{
    position:"absolute",
    right:18,
    top:18,
    width:38,
    height:38,
    borderRadius:19,
    backgroundColor:colors.lightBlue,
    alignItems:"center",
    justifyContent:"center"
  },

  modalIcon:{
    width:58,
    height:58,
    borderRadius:18,
    alignItems:"center",
    justifyContent:"center"
  },

  modalTitle:{
    fontSize:24,
    fontWeight:"900",
    color:colors.text,
    marginTop:15
  },

  modalSubtitle:{
    fontSize:13,
    color:colors.secondary,
    marginTop:5,
    lineHeight:19
  },

  modalDate:{
    fontSize:11,
    color:colors.muted,
    marginTop:14
  },

  modalAmount:{
    fontSize:27,
    fontWeight:"900",
    marginTop:14
  },

  modalButton:{
    height:50,
    borderRadius:15,
    backgroundColor:colors.primary,
    alignItems:"center",
    justifyContent:"center",
    marginTop:22
  },

  modalButtonText:{
    color:colors.onPrimary,
    fontWeight:"900"
  }

});
