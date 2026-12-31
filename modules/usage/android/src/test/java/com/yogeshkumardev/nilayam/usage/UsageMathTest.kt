package com.yogeshkumardev.nilayam.usage

import org.junit.Assert.assertEquals
import org.junit.Test

private const val MIN = 60_000L

class UsageMathTest {
  private fun on(app: String, at: Long, screen: String = "Main") = ScreenEvent(app, screen, Kind.OPENED, at * MIN)
  private fun pause(app: String, at: Long, screen: String = "Main") = ScreenEvent(app, screen, Kind.PAUSED, at * MIN)
  private fun stop(app: String, at: Long, screen: String = "Main") = ScreenEvent(app, screen, Kind.STOPPED, at * MIN)
  private fun off(at: Long) = ScreenEvent("android", "", Kind.ALL_CLOSED, at * MIN)
  private fun spent(vararg events: ScreenEvent, now: Long = 1000, bounds: List<Long> = listOf(0, 1000)) =
    timeSpent(events.asSequence(), bounds.map { it * MIN }, now * MIN)
  private fun minutes(result: TimeSpent, span: Int = 0) = result.spans[span].mapValues { it.value / MIN }

  @Test fun addsUpSeparateVisits() =
    assertEquals(mapOf("a" to 15L, "b" to 5L), minutes(spent(on("a", 0), pause("a", 10), on("b", 10), pause("b", 15), on("a", 20), pause("a", 25))))

  @Test fun countsAnAppThatIsStillOpen() {
    val result = spent(on("a", 10), now = 30)
    assertEquals(mapOf("a" to 20L), minutes(result))
    assertEquals(setOf("a"), result.open)
  }

  @Test fun movingBetweenScreensIsOneVisit() =
    assertEquals(mapOf("a" to 20L), minutes(spent(on("a", 0, "List"), on("a", 10, "Detail"), pause("a", 10, "List"), stop("a", 11, "List"), pause("a", 20, "Detail"))))

  @Test fun aLateStopDoesNotCloseTheNextScreenOfTheSameName() =
    assertEquals(mapOf("a" to 20L), minutes(spent(on("a", 0), pause("a", 5), on("a", 5), stop("a", 6), pause("a", 20))))

  @Test fun aStopWithoutAPauseStillCloses() =
    assertEquals(mapOf("a" to 8L), minutes(spent(on("a", 0), stop("a", 8))))

  @Test fun findsTheAppInFront() {
    assertEquals("b", lastOpened(sequenceOf(on("a", 0), pause("a", 1), on("b", 1), pause("a", 2), off(3))))
    assertEquals(null, lastOpened(sequenceOf(pause("a", 1), stop("a", 2))))
  }

  @Test fun moreTimeCountsFromNow() =
    assertEquals(55 * MIN, withMore(50 * MIN))

  @Test fun saysSoFiveMinutesBefore() {
    assertEquals(40 * MIN, untilNext(45 * MIN, 45 * MIN, warned = false))
    assertEquals(45 * MIN, untilNext(45 * MIN, 45 * MIN, warned = true))
    assertEquals(3 * MIN, untilNext(45 * MIN, 3 * MIN, warned = false))
    assertEquals(true, isNearlyUp(45 * MIN, 5 * MIN))
    assertEquals(false, isNearlyUp(45 * MIN, 6 * MIN))
    assertEquals(false, isNearlyUp(45 * MIN, 0))
  }

  @Test fun aShortLimitHasNoWordBefore() {
    assertEquals(10 * MIN, untilNext(10 * MIN, 10 * MIN, warned = false))
    assertEquals(false, isNearlyUp(10 * MIN, 4 * MIN))
  }

  @Test fun namesWhatIsClosed() {
    assertEquals("A is closed for today", closedTitle(listOf("A")))
    assertEquals("A and B are closed for today", closedTitle(listOf("A", "B")))
    assertEquals("3 apps are closed for today", closedTitle(listOf("A", "B", "C")))
  }

  @Test fun screenOffClosesEverything() {
    val result = spent(on("a", 0), off(12), now = 500)
    assertEquals(mapOf("a" to 12L), minutes(result))
    assertEquals(emptySet<String>(), result.open)
  }

  @Test fun splitsAVisitAtMidnight() {
    val result = spent(on("a", 90), pause("a", 130), bounds = listOf(0, 100, 200), now = 200)
    assertEquals(mapOf("a" to 10L), minutes(result, 0))
    assertEquals(mapOf("a" to 30L), minutes(result, 1))
  }

  @Test fun onlyCountsFromTheFirstEdge() =
    assertEquals(mapOf("a" to 5L), minutes(spent(on("a", 80), pause("a", 105), bounds = listOf(100, 200), now = 200)))

  @Test fun looksAgainWhenTheFirstOpenAppCouldRunOut() =
    assertEquals(20 * MIN, nextCheck(0, 1000 * MIN, listOf(Left(20 * MIN, true), Left(45 * MIN, false))))

  @Test fun doesNotCheckConstantlyForAClosedApp() =
    assertEquals(3 * MIN, nextCheck(0, 1000 * MIN, listOf(Left(2_000, false))))

  @Test fun neverLooksPastMidnight() {
    assertEquals(10 * MIN, nextCheck(0, 10 * MIN, listOf(Left(20 * MIN, true))))
    assertEquals(10 * MIN, nextCheck(0, 10 * MIN, emptyList()))
  }

  @Test fun saysTimesInWords() {
    assertEquals("45 minutes", inWords(45))
    assertEquals("1 hour", inWords(60))
    assertEquals("1 hour 30 minutes", inWords(90))
    assertEquals("2 hours 1 minute", inWords(121))
  }
}
