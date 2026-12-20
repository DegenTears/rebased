import pytest
import numpy as np
from simulator.portfolio import Portfolio
from simulator.risk import RiskProfile
from simulator.taxes import TaxCalculator
from simulator.monte_carlo import run_simulation
from simulator.events import LifeEvent

def test_risk_profile():
    risk = RiskProfile(tolerance_score=1)
    assert risk.expected_return == pytest.approx(0.03)
    assert risk.volatility == pytest.approx(0.02)

    risk_high = RiskProfile(tolerance_score=10)
    assert risk_high.expected_return == pytest.approx(0.10)
    assert risk_high.volatility == pytest.approx(0.20)

def test_portfolio_apply_return():
    risk = RiskProfile(5)
    portfolio = Portfolio(1000, risk)
    portfolio.apply_return(0.10)
    assert portfolio.balance == 1100
    assert portfolio.taxable_income == 100

    portfolio.apply_return(-0.10)
    assert portfolio.balance == 990
    assert portfolio.taxable_income == 0

def test_tax_calculator():
    calc = TaxCalculator(brackets=[(1000, 0.10), (5000, 0.20), (float('inf'), 0.30)])

    # Income 500: tax = 500 * 0.10 = 50
    assert calc.calculate_taxes(500) == 50

    # Income 2000: tax = 1000 * 0.10 + 1000 * 0.20 = 100 + 200 = 300
    assert calc.calculate_taxes(2000) == 300

def test_monte_carlo():
    risk = RiskProfile(5)
    portfolio = Portfolio(1000, risk)

    # Mock life event manager that does nothing
    class MockManager:
        def reset(self): pass
        def trigger_events(self, year): return []

    results = run_simulation(5, 10, portfolio, MockManager(), TaxCalculator())
    assert results.shape == (10, 6) # 10 trials, 5 years + initial year
    assert np.all(results[:, 0] == 1000) # Initial balance is 1000 for all trials

def test_life_event():
    # Force probability to 1.0 to ensure it always occurs for test
    event = LifeEvent("Test", 1.0, 500)
    assert event.check_occurrence() == True

    # Force probability to 0.0 to ensure it never occurs for test
    event_never = LifeEvent("Test Never", 0.0, 500)
    assert event_never.check_occurrence() == False
