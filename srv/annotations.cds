using TrainingService from './service';

annotate TrainingService.Training with {
  name        @title: '{i18n>TrainingName}';
  date        @title: '{i18n>TrainingDate}';
  status      @title: '{i18n>TrainingStatus}';
  description @title: '{i18n>TrainingDescription}';
};

annotate TrainingService.Training with @(
  UI.HeaderInfo: {
    TypeName      : '{i18n>Training}',
    TypeNamePlural: '{i18n>Trainings}',  // ← plural diferente
  }
);