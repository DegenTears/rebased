import numpy as np

class LifeEvent:
    def __init__(self, name, annual_probability, financial_impact):
        """
        Base class for life events.

        Args:
            name (str): Name of the event.
            annual_probability (float): Probability of occurring in any given year (0.0 to 1.0).
            financial_impact (float): The financial impact (negative for cost, positive for windfall).
        """
        self.name = name
        self.annual_probability = annual_probability
        self.financial_impact = financial_impact

    def check_occurrence(self):
        return np.random.random() < self.annual_probability

class MedicalEmergency(LifeEvent):
    def __init__(self, cost=50000, probability=0.05):
        super().__init__("Medical Emergency", probability, -cost)

class JobLoss(LifeEvent):
    def __init__(self, lost_income=80000, probability=0.10):
        super().__init__("Job Loss", probability, -lost_income)

class Inheritance(LifeEvent):
    def __init__(self, amount=100000, probability=0.02):
        super().__init__("Inheritance", probability, amount)

class LifeEventManager:
    def __init__(self, events):
        self.events = events

    def reset(self):
        pass # Can be used to reset states if events are one-time

    def trigger_events(self, year):
        occurred_events = []
        for event in self.events:
            if event.check_occurrence():
                occurred_events.append(event)
        return occurred_events
