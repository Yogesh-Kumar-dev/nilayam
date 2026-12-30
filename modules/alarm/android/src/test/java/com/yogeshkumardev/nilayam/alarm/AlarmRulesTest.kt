package com.yogeshkumardev.nilayam.alarm

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AlarmRulesTest {
  private val now = 1_000 * MINUTE
  private fun entry(id: String, minutes: Long, ring: String = "alarm", rings: Int = 0) =
    Entry(id, now + minutes * MINUTE, ring, rings)

  @Test fun ringsWhatIsDueAndKeepsTheRest() {
    val due = pickDue(listOf(entry("chore:1", 0, "once"), entry("chore:2", 5)), now, busy = false)
    assertEquals("chore:1", due.now?.id)
    assertEquals(listOf("chore:2"), due.keep.map { it.id })
  }

  @Test fun comesBackTwiceThenStops() {
    val first = pickDue(listOf(entry("chore:1", 0)), now, busy = false)
    assertEquals(now + 6 * MINUTE, first.keep.single().at)
    val second = pickDue(first.keep, now + 6 * MINUTE, busy = false)
    assertEquals(2, second.keep.single().rings)
    val third = pickDue(second.keep, now + 12 * MINUTE, busy = false)
    assertEquals("chore:1", third.now?.id)
    assertTrue(third.keep.isEmpty())
  }

  @Test fun waterRingsOnce() = assertNull(afterRinging(entry("water:1", 0, "once"), now))

  @Test fun medicineGoesFirstAndTheOtherWaits() {
    val due = pickDue(listOf(entry("chore:1", -1, "once"), entry("dose:1", 0, "once")), now, busy = false)
    assertEquals("dose:1", due.now?.id)
    assertEquals(listOf("chore:1" to now + WAIT_TURN_MS), due.keep.map { it.id to it.at })
  }

  @Test fun nothingInterruptsAnAlarm() {
    val due = pickDue(listOf(entry("dose:1", 0)), now, busy = true)
    assertNull(due.now)
    assertEquals(now + WAIT_TURN_MS, due.keep.single().at)
  }

  @Test fun forgetsWhatWasMissedWhileThePhoneWasOff() {
    val due = pickDue(listOf(entry("chore:1", -45), entry("chore:2", 60)), now, busy = false)
    assertNull(due.now)
    assertEquals(listOf("chore:2"), due.keep.map { it.id })
  }

  @Test fun aNewPlanKeepsARingStillWaitingForAnAnswer() {
    val again = entry("dose:1", 4, rings = 1)
    val plan = listOf(entry("dose:2", 60))
    assertEquals(listOf("dose:2", "dose:1"), merge(plan, listOf(again), setOf("dose:1"), now).map { it.id })
    assertEquals(listOf("dose:2"), merge(plan, listOf(again), emptySet(), now).map { it.id })
  }

  @Test fun thePlanWinsWhenBothHaveIt() {
    val plan = listOf(entry("check:1", 10))
    assertEquals(plan, merge(plan, listOf(entry("check:1", 20)), setOf("check:1"), now))
  }

  @Test fun readsMoreTime() {
    assertEquals(10, moreMinutes("more10"))
    assertNull(moreMinutes("done"))
    assertNull(moreMinutes("more"))
  }

  @Test fun getsLouderButNotTooLoud() {
    assertEquals(0.3f, volumeAt(0), 0.001f)
    assertTrue(volumeAt(15_000) in 0.6f..0.7f)
    assertEquals(1f, volumeAt(120_000), 0.001f)
  }
}
