package com.yogeshkumardev.nilayam.home

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class HomeRulesTest {
  private val starts = listOf(100L, 200L, 300L)

  @Test fun showsTheLatestThatHasStarted() {
    assertEquals(listOf(0, 0, 1, 2), listOf(50L, 100L, 250L, 900L).map { viewAt(starts, it) })
    assertEquals(0, viewAt(emptyList(), 5))
  }

  @Test fun wakesForTheNextOne() {
    assertEquals(200L, nextStart(starts, 100))
    assertNull(nextStart(starts, 300))
  }

  @Test fun countsTapsUpToTheLast() {
    assertEquals(listOf(0, 1, 2, 2), listOf(0, 1, 2, 9).map { countAfter(it, 3) })
    assertEquals(0, countAfter(4, 0))
  }
}
