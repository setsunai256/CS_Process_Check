from abc import ABC, abstractmethod


class TaskEngine(ABC):

    @abstractmethod
    def generate_variant(self):
        pass

    @abstractmethod
    def get_steps(self, variant):
        pass

    @abstractmethod
    def validate_step(self, variant, step_index, answer):
        pass